// backend/routes/repairs.js
import { Router } from "express";
import { randomUUID } from "node:crypto";
import path from "node:path";
import fs from "node:fs";
import { query } from "../config/db.js";
import { uploadPhotos } from "../middleware/upload.js";

const router = Router();

// Build absolute URLs with BACKEND_URL (fallback to http://localhost:PORT)
const BASE = String(
  process.env.BACKEND_URL || `http://localhost:${process.env.PORT || 8080}`
).replace(/\/+$/, "");

/* ---------------- helpers ---------------- */
const isPhone = (v) => /^\+?\d{9,15}$/.test((v || "").trim());
const toAmount = (v) => {
  const raw = String(v ?? "").replace(/[^\d.]/g, "");
  if (raw === "") return 0;
  const n = Number(raw);
  if (Number.isNaN(n)) throw new Error("Invalid price");
  return Math.round(n * 100) / 100;
};

// YYYY-MM-DD -> Date at local midnight
const dateFromYMD = (s) => {
  if (!s) return null;
  const [y, m, d] = String(s).split("-").map(Number);
  if (!y || !m || !d) return null;
  return new Date(y, m - 1, d, 0, 0, 0, 0);
};
const isFutureDate = (ymd) => {
  const d = dateFromYMD(ymd);
  if (!d) return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return d > today; // strictly future (not today)
};

// normalize whatever is saved (relative path, windows path, etc.) to absolute URL
function toAbsUrl(u) {
  if (!u) return null;
  let s = String(u).trim().replace(/\\/g, "/");
  if (/^https?:\/\//i.test(s)) return s;
  const i = s.toLowerCase().indexOf("/uploads/");
  if (i >= 0) s = s.slice(i);
  if (!s.startsWith("/")) s = `/${s}`;
  if (!s.startsWith("/uploads/")) s = `/uploads${s}`;
  return `${BASE}${s}`;
}

// shape a DB row so FE can use absolute photos easily
function shapeRow(r) {
  const photos = Array.isArray(r.photos) ? r.photos.filter(Boolean) : [];
  const photos_abs = photos
    .map((p) => (p && p.url ? toAbsUrl(p.url) : null))
    .filter(Boolean);
  // also keep abs_url beside each photo object for convenience
  const photos_enh = photos.map((p) => ({
    ...p,
    abs_url: p?.url ? toAbsUrl(p.url) : null,
  }));
  return { ...r, photos: photos_enh, photos_abs };
}

/* ---- detect price column (price_lkr vs price) ---- */
let PRICE_COL = "price_lkr";
let priceColChecked = false;
async function ensurePriceColumn() {
  if (priceColChecked) return PRICE_COL;
  const { rows } = await query(
    `SELECT column_name
       FROM information_schema.columns
      WHERE table_name='repairs' AND column_name IN ('price_lkr','price')`
  );
  const names = rows.map((r) => r.column_name);
  if (names.includes("price_lkr")) PRICE_COL = "price_lkr";
  else if (names.includes("price")) PRICE_COL = "price";
  priceColChecked = true;
  return PRICE_COL;
}

/* ---- ensure battery columns exist (auto-migrate) ---- */
let batteryColsChecked = false;
async function ensureBatteryColumns() {
  if (batteryColsChecked) return;

  const { rows } = await query(`
    SELECT column_name
      FROM information_schema.columns
     WHERE table_name='repairs'
       AND column_name IN ('battery_type','battery_other','warranty_expiry')
  `);
  const names = rows.map((r) => r.column_name);

  const parts = [];
  if (!names.includes("battery_type")) parts.push(`ADD COLUMN battery_type VARCHAR(20)`);
  if (!names.includes("battery_other")) parts.push(`ADD COLUMN battery_other TEXT`);
  if (!names.includes("warranty_expiry")) parts.push(`ADD COLUMN warranty_expiry DATE`);

  if (parts.length) {
    await query(`ALTER TABLE repairs ${parts.join(", ")}`);
    try {
      await query(`CREATE INDEX IF NOT EXISTS idx_repairs_warranty_expiry ON repairs (warranty_expiry)`);
    } catch {}
  }

  batteryColsChecked = true;
}

/* ---------------- routes ---------------- */

/* CREATE: POST /api/repairs  (multipart: "payload" JSON + "photos"[] files) */
router.post("/", async (req, res, next) => {
  try {
    const id = randomUUID();
    // tell multer to store under /uploads/repairs/<id>
    req._uploadSubdir = path.join("repairs", id);

    await ensurePriceColumn();
    await ensureBatteryColumns();

    uploadPhotos(req, res, async (err) => {
      if (err) return next(err);

      let payload;
      try {
        payload = JSON.parse(req.body.payload || "{}");
      } catch {
        return res.status(400).json({ ok: false, error: "Invalid JSON payload" });
      }

      const {
        customerName,
        scaleDetails,
        phone,
        service,    // 'repair' | 'battery'
        complaint,
        status,     // 'pending' | 'delivered' | 'finished'
        price,

        // 🔋 NEW from FE
        batteryType,   // '4V' | '6V' | 'other'
        batteryOther,  // string when 'other'
        warrantyDate,  // 'YYYY-MM-DD'
      } = payload;

      const errors = {};
      if (!customerName?.trim()) errors.customerName = "Customer name is required.";
      if (!scaleDetails?.trim()) errors.scaleDetails = "Scale details are required.";
      if (!isPhone(phone)) errors.phone = "Invalid phone.";
      if (!["repair", "battery"].includes(service)) errors.service = "Invalid service.";
      if (!complaint?.trim()) errors.complaint = "Complaint is required.";
      if (!["pending", "delivered", "finished"].includes(status)) errors.status = "Invalid status.";

      // 🔋 battery-only validation
      let bt = null, bo = null, we = null;
      if (service === "battery") {
        if (!batteryType) errors.batteryType = "Battery type is required.";
        if (batteryType === "other" && !String(batteryOther || "").trim())
          errors.batteryOther = "Battery details required.";
        if (!warrantyDate) {
          errors.warrantyDate = "Warranty expiry date required.";
        } else if (!isFutureDate(warrantyDate)) {
          errors.warrantyDate = "Warranty date must be a future date (not today).";
        }
        bt = batteryType || null;
        bo = batteryType === "other" ? String(batteryOther || "").trim() : null;
        we = warrantyDate || null; // stored as DATE
      }

      let price_lkr = 0;
      try { price_lkr = toAmount(price); } catch { errors.price = "Price must be a number."; }

      if (Object.keys(errors).length) {
        return res.status(422).json({ ok: false, errors });
      }

      // dynamic price column
      const sql = `
        INSERT INTO repairs (id, customer_name, scale_details, phone, service, complaint, status, ${PRICE_COL},
                             battery_type, battery_other, warranty_expiry,
                             created_at, updated_at)
        VALUES ($1,$2,$3,$4,$5,$6,$7,$8,
                $9,$10,$11,
                now(), now())
      `;
      await query(sql, [
        id,
        customerName.trim(),
        scaleDetails.trim(),
        phone.trim(),
        service,
        complaint.trim(),
        status,
        price_lkr,
        bt, bo, we,
      ]);

      // save photo metadata
      const basePublic = `/uploads/${req._uploadSubdir.replace(/\\/g, "/")}`;
      const files = Array.isArray(req.files) ? req.files : [];
      if (files.length) {
        await Promise.all(
          files.map((f) => {
            const photoId = randomUUID();
            const publicUrl = `${basePublic}/${encodeURIComponent(path.basename(f.path))}`;
            return query(
              `INSERT INTO repair_photos (id, repair_id, url, path, bytes, created_at)
               VALUES ($1,$2,$3,$4,$5, now())`,
              [photoId, id, publicUrl, f.path, f.size]
            );
          })
        );
      }

      res.status(201).json({ ok: true, id });
    });
  } catch (e) {
    next(e);
  }
});

/* LIST: GET /api/repairs?status=...&service=... */
router.get("/", async (req, res, next) => {
  try {
    const { status, service } = req.query;

    const clauses = [];
    const params = [];

    if (status && ["pending", "delivered", "finished"].includes(String(status).toLowerCase())) {
      params.push(String(status).toLowerCase());
      clauses.push(`r.status = $${params.length}`);
    }
    if (service && ["repair", "battery"].includes(String(service).toLowerCase())) {
      params.push(String(service).toLowerCase());
      clauses.push(`r.service = $${params.length}`);
    }

    const where = clauses.length ? `WHERE ${clauses.join(" AND ")}` : "";

    const { rows } = await query(
      `SELECT r.*,
              COALESCE(
                json_agg(jsonb_build_object('id', p.id, 'url', p.url, 'bytes', p.bytes))
                FILTER (WHERE p.id IS NOT NULL), '[]'
              ) AS photos
         FROM repairs r
         LEFT JOIN repair_photos p ON p.repair_id = r.id
        ${where}
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 200`,
      params
    );

    res.json({ ok: true, items: rows.map(shapeRow) });
  } catch (e) {
    next(e);
  }
});

/* READ ONE: GET /api/repairs/:id */
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    const { rows } = await query(
      `SELECT r.*,
              COALESCE(
                json_agg(jsonb_build_object('id', p.id, 'url', p.url, 'bytes', p.bytes))
                FILTER (WHERE p.id IS NOT NULL), '[]'
              ) AS photos
         FROM repairs r
         LEFT JOIN repair_photos p ON p.repair_id = r.id
        WHERE r.id = $1
        GROUP BY r.id`,
      [id]
    );
    if (!rows.length) return res.status(404).json({ ok: false, error: "Not found" });
    res.json({ ok: true, item: shapeRow(rows[0]) });
  } catch (e) {
    next(e);
  }
});

/* UPDATE: PUT /api/repairs/:id */
router.put("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
    await ensurePriceColumn();
    await ensureBatteryColumns();

    const {
      customerName,
      scaleDetails,
      phone,
      service,   // 'repair' | 'battery'
      complaint,
      status,    // 'pending' | 'delivered' | 'finished'
      price,

      // 🔋 NEW
      batteryType,
      batteryOther,
      warrantyDate,
    } = req.body || {};

    const errors = {};
    if (!customerName?.trim()) errors.customerName = "Customer name is required.";
    if (!scaleDetails?.trim()) errors.scaleDetails = "Scale details are required.";
    if (!isPhone(phone)) errors.phone = "Invalid phone.";
    if (!["repair", "battery"].includes(service)) errors.service = "Invalid service.";
    if (!complaint?.trim()) errors.complaint = "Complaint is required.";
    if (!["pending", "delivered", "finished"].includes(status)) errors.status = "Invalid status.";

    let price_lkr = 0;
    try { price_lkr = toAmount(price); } catch { errors.price = "Price must be a number."; }

    // 🔋 battery checks
    let bt = null, bo = null, we = null;
    if (service === "battery") {
      if (!batteryType) errors.batteryType = "Battery type is required.";
      if (batteryType === "other" && !String(batteryOther || "").trim())
        errors.batteryOther = "Battery details required.";
      if (!warrantyDate) {
        errors.warrantyDate = "Warranty expiry date required.";
      } else if (!isFutureDate(warrantyDate)) {
        errors.warrantyDate = "Warranty date must be a future date (not today).";
      }
      bt = batteryType || null;
      bo = batteryType === "other" ? String(batteryOther || "").trim() : null;
      we = warrantyDate || null;
    }

    if (Object.keys(errors).length) return res.status(422).json({ ok: false, errors });

    const sql = `
      UPDATE repairs
         SET customer_name=$1,
             scale_details=$2,
             phone=$3,
             service=$4,
             complaint=$5,
             status=$6,
             ${PRICE_COL}=$7,
             battery_type=$8,
             battery_other=$9,
             warranty_expiry=$10,
             updated_at=now()
       WHERE id=$11
    `;
    const { rowCount } = await query(sql, [
      customerName.trim(),
      scaleDetails.trim(),
      phone.trim(),
      service,
      complaint.trim(),
      status,
      price_lkr,
      bt, bo, we,
      id,
    ]);
    if (!rowCount) return res.status(404).json({ ok: false, error: "Not found" });

    const { rows } = await query(
      `SELECT r.*,
              COALESCE(json_agg(jsonb_build_object('id', p.id, 'url', p.url, 'bytes', p.bytes))
               FILTER (WHERE p.id IS NOT NULL), '[]') AS photos
         FROM repairs r
         LEFT JOIN repair_photos p ON p.repair_id = r.id
        WHERE r.id = $1
        GROUP BY r.id`,
      [id]
    );
    res.json({ ok: true, item: shapeRow(rows[0]) });
  } catch (e) {
    console.error("PUT /api/repairs/:id error:", e);
    res.status(500).json({ ok: false, error: e?.message || "Server error" });
  }
});

/* DELETE: DELETE /api/repairs/:id */
router.delete("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;

    // fetch photos for file deletion
    let photosRes = { rows: [] };
    try {
      photosRes = await query(
        `SELECT id, path FROM repair_photos WHERE repair_id=$1`,
        [id]
      );
    } catch (e) {
      // table might not exist in older schema — ignore
    }

    // delete photos first (FK safe)
    try {
      await query(`DELETE FROM repair_photos WHERE repair_id=$1`, [id]);
    } catch {}

    // delete repair
    const { rowCount } = await query(`DELETE FROM repairs WHERE id=$1`, [id]);
    if (!rowCount) return res.status(404).json({ ok: false, error: "Not found" });

    // delete files (best-effort)
    for (const p of photosRes.rows || []) {
      try { if (p.path) fs.unlinkSync(p.path); } catch {}
    }
    // delete folder
    const dir = path.join(process.env.UPLOAD_DIR || "uploads", "repairs", id);
    try { fs.rmSync(dir, { recursive: true, force: true }); } catch {}

    res.json({ ok: true });
  } catch (e) {
    console.error("DELETE /api/repairs/:id error:", e);
    res.status(500).json({ ok: false, error: e?.message || "Server error" });
  }
});

export default router;
