// backend/middleware/upload.js
import multer from "multer";
import path from "node:path";
import fs from "node:fs";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

// ensure base dir
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    // we’ll mount per-repair subfolders later in the route using req._uploadSubdir
    const sub = req._uploadSubdir || "";
    const dir = path.join(UPLOAD_DIR, sub);
    fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || ".jpg";
    const base = path.basename(file.originalname, ext).replace(/[^\w.-]/g, "_");
    const stamp = Date.now();
    cb(null, `${base}-${stamp}${ext.toLowerCase()}`);
  },
});

function fileFilter(_req, file, cb) {
  if (!file.mimetype.startsWith("image/")) {
    return cb(
      new multer.MulterError("LIMIT_UNEXPECTED_FILE", "Only images are allowed")
    );
  }
  cb(null, true);
}

export const uploadPhotos = multer({
  storage,
  fileFilter,
  limits: {
    files: 6, // front-end also enforces
    fileSize: 6 * 1024 * 1024, // 6MB
  },
}).array("photos", 6);
