import { Router } from "express";
import path from "node:path";
import fs from "node:fs";
import multer from "multer";
import { v4 as uuid } from "uuid";
import { body, validationResult } from "express-validator";
import { pool } from "../config/db.js";

const router = Router();

// --- uploads to /uploads ---
const UPLOAD_DIR = path.join(process.cwd(), "uploads");
if (!fs.existsSync(UPLOAD_DIR)) fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, UPLOAD_DIR),
  filename: (_, file, cb) =>
    cb(null, `${uuid()}${path.extname(file.originalname).toLowerCase()}`),
});
const upload = multer({
  storage,
  fileFilter: (_req, file, cb) => {
    const ok = /image\/(png|jpe?g|webp)/.test(file.mimetype);
    cb(ok ? null : new Error("Only PNG/JPG/WEBP allowed"), ok);
  },
  limits: { files: 6, fileSize: 4 * 1024 * 1024 },
});

// validators
const createValidations = [
  body("customerName").trim().notEmpty(),
  body("phone").trim().notEmpty(),
  body("scaleDetails").trim().notEmpty(),
  body("service").isIn(["repair","battery_change"]),
  body("status").isIn(["pending","delivered","finished"]),
  body("price").optional({ values: "falsy" }).isFloat({ min: 0 }),
  body("complaint").optional().isLength({ max: 500 }),
];

// POST /api/jobs
router.post("/", upload.array("photos", 6), createValidations, async (req, res) => {
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    for (const f of req.files || []) try { fs.unlinkSync(f.path); } catch {}
    return res.status(400).json({ ok:false, errors: errors.array() });
  }

  const { customerName, phone, scaleDetails, complaint = "", service, status, price = null } = req.body;
  const photos = (req.files || []).map(f => ({
    path: `/uploads/${path.basename(f.path)}`,
    size_kb: Math.round((f.size || 0)/1024),
  }));

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const { rows: custRows } = await client.query(
      `INSERT INTO customers(name, phone)
       VALUES ($1,$2)
       ON CONFLICT (phone) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [customerName, phone]
    );
    const customerId = custRows[0].id;

    const { rows: jobRows } = await client.query(
      `INSERT INTO jobs (customer_id, scale_details, complaint, service, status, price_lkr)
       VALUES ($1,$2,$3,$4,$5,$6)
       RETURNING id, created_at`,
      [customerId, scaleDetails, complaint, service, status, price]
    );
    const jobId = jobRows[0].id;

    for (const p of photos) {
      await client.query(
        `INSERT INTO job_photos (job_id, path, size_kb) VALUES ($1,$2,$3)`,
        [jobId, p.path, p.size_kb || null]
      );
    }

    await client.query("COMMIT");
    res.status(201).json({
      ok: true,
      message: "Job saved",
      job: {
        id: jobId,
        createdAt: jobRows[0].created_at,
        customer: { name: customerName, phone },
        service, status, price: price ? Number(price) : null,
        scaleDetails, complaint,
        photos: photos.map(p => ({ url: p.path, sizeKB: p.size_kb })),
      },
    });
  } catch (e) {
    await client.query("ROLLBACK");
    for (const f of req.files || []) try { fs.unlinkSync(f.path); } catch {}
    console.error(e);
    res.status(500).json({ ok:false, error:"Failed to save job" });
  } finally {
    client.release();
  }
});

// GET /api/jobs/:id
router.get("/:id", async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query(
    `SELECT j.*, c.name AS customer_name, c.phone
     FROM jobs j JOIN customers c ON c.id = j.customer_id
     WHERE j.id = $1`, [id]
  );
  if (!rows[0]) return res.status(404).json({ ok:false, error:"Not found" });

  const { rows: pics } = await pool.query(
    `SELECT id, path, size_kb FROM job_photos WHERE job_id=$1 ORDER BY id`, [id]
  );

  res.json({
    ok:true,
    job: {
      ...rows[0],
      customer: { name: rows[0].customer_name, phone: rows[0].phone },
      photos: pics.map(p => ({ id: p.id, url: p.path, sizeKB: p.size_kb })),
    }
  });
});

// GET /api/jobs
router.get("/", async (req, res) => {
  const { q = "", status, page = 1, pageSize = 10 } = req.query;
  const off = (Number(page) - 1) * Number(pageSize);
  const params = [];
  const where = [];

  if (q) { params.push(`%${q}%`); where.push(`(c.name ILIKE $${params.length} OR c.phone ILIKE $${params.length})`); }
  if (status && ["pending","delivered","finished"].includes(status)) {
    params.push(status); where.push(`j.status = $${params.length}`);
  }

  const base = `
    FROM jobs j JOIN customers c ON c.id = j.customer_id
    ${where.length ? "WHERE " + where.join(" AND ") : ""}
  `;

  const { rows: totalRows } = await pool.query(`SELECT COUNT(*) ${base}`, params);
  params.push(pageSize, off);
  const { rows } = await pool.query(
    `SELECT j.id, j.service, j.status, j.price_lkr, j.created_at,
            c.name AS customer_name, c.phone
     ${base}
     ORDER BY j.created_at DESC
     LIMIT $${params.length - 1} OFFSET $${params.length}`,
    params
  );

  res.json({ ok:true, total: Number(totalRows[0].count), rows });
});

export default router;
