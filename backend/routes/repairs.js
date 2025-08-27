// backend/routes/repairs.js
import { Router } from "express";
import { randomUUID } from "node:crypto";
import path from "node:path";
import { query } from "../config/db.js";
import { uploadPhotos } from "../middleware/upload.js";

const router = Router();

// Helpers
const isPhone = (v) => /^\+?\d{9,15}$/.test((v || "").trim());
const toAmount = (v) => {
  const raw = String(v ?? "").replace(/[^\d.]/g, "");
  if (raw === "") return 0;
  const n = Number(raw);
  if (Number.isNaN(n)) throw new Error("Invalid price");
  return Math.round(n * 100) / 100;
};

// POST /api/repairs  (expects multipart/form-data with "payload" JSON + images as "photos")
router.post("/", async (req, res, next) => {
  try {
    // 1) Parse payload JSON first (we must read multipart body with multer, but we also need the repair-id folder)
    // We'll generate the id & set an upload subfolder so multer writes into /uploads/repairs/<id>
    const id = randomUUID();
    req._uploadSubdir = path.join("repairs", id);

    // Run multer
    uploadPhotos(req, res, async (err) => {
      if (err) return next(err);

      let payload;
      try {
        payload = JSON.parse(req.body.payload || "{}");
      } catch {
        return res
          .status(400)
          .json({ ok: false, error: "Invalid JSON payload" });
      }

      // 2) Validate
      const {
        customerName,
        scaleDetails,
        phone,
        service, // 'repair' | 'battery'
        complaint,
        status, // 'pending' | 'delivered' | 'finished'
        price, // number
      } = payload;

      const errors = {};
      if (!customerName?.trim())
        errors.customerName = "Customer name is required.";
      if (!scaleDetails?.trim())
        errors.scaleDetails = "Scale details are required.";
      if (!isPhone(phone)) errors.phone = "Invalid phone.";
      if (!["repair", "battery"].includes(service))
        errors.service = "Invalid service.";
      if (!complaint?.trim()) errors.complaint = "Complaint is required.";
      if (!["pending", "delivered", "finished"].includes(status))
        errors.status = "Invalid status.";

      let price_lkr = 0;
      try {
        price_lkr = toAmount(price);
      } catch {
        errors.price = "Price must be a number.";
      }

      if (Object.keys(errors).length) {
        return res.status(422).json({ ok: false, errors });
      }

      // 3) Insert into DB
      const nowCols = "created_at, updated_at";
      await query(
        `INSERT INTO repairs (id, customer_name, scale_details, phone, service, complaint, status, price_lkr, ${nowCols})
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8, now(), now())`,
        [
          id,
          customerName.trim(),
          scaleDetails.trim(),
          phone.trim(),
          service,
          complaint.trim(),
          status,
          price_lkr,
        ]
      );

      // 4) Save photos metadata (if any)
      const basePublic = `/uploads/${req._uploadSubdir.replace(/\\/g, "/")}`;
      const files = Array.isArray(req.files) ? req.files : [];
      if (files.length) {
        const rows = [];
        for (const f of files) {
          const photoId = randomUUID();
          const publicUrl = `${basePublic}/${encodeURIComponent(
            path.basename(f.path)
          )}`;
          rows.push(
            query(
              `INSERT INTO repair_photos (id, repair_id, url, path, bytes, created_at)
             VALUES ($1,$2,$3,$4,$5, now())`,
              [photoId, id, publicUrl, f.path, f.size]
            )
          );
        }
        await Promise.all(rows);
      }

      // 5) Respond with created resource (minimal)
      res.status(201).json({ ok: true, id });
    });
  } catch (e) {
    next(e);
  }
});

// GET /api/repairs?status=pending|delivered|finished  (list)
router.get("/", async (req, res, next) => {
  try {
    const { status } = req.query;
    const params = [];
    let where = "";
    if (status && ["pending", "delivered", "finished"].includes(status)) {
      params.push(status);
      where = "WHERE r.status = $1";
    }

    const { rows } = await query(
      `SELECT r.*, 
              COALESCE(json_agg(jsonb_build_object('id', p.id, 'url', p.url, 'bytes', p.bytes))
                       FILTER (WHERE p.id IS NOT NULL), '[]') AS photos
         FROM repairs r
         LEFT JOIN repair_photos p ON p.repair_id = r.id
        ${where}
        GROUP BY r.id
        ORDER BY r.created_at DESC
        LIMIT 200`,
      params
    );

    res.json({ ok: true, items: rows });
  } catch (e) {
    next(e);
  }
});

// GET /api/repairs/:id  (single)
router.get("/:id", async (req, res, next) => {
  try {
    const { id } = req.params;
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
    if (!rows.length)
      return res.status(404).json({ ok: false, error: "Not found" });
    res.json({ ok: true, item: rows[0] });
  } catch (e) {
    next(e);
  }
});

export default router;
