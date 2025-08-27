// backend/index.js
import express from "express";
import cors from "cors";
import cookieParser from "cookie-parser";
import morgan from "morgan";
import path from "node:path";
import dotenv from "dotenv";

import { testDbConnection } from "./config/db.js";
import authRouter from "./routes/auth.js";
import repairsRouter from "./routes/repairs.js"; // ⬅️ add this

// env
dotenv.config({
  path:
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : ".env.development",
});

const app = express();

const PORT = process.env.PORT || 8080;
const CORS_ORIGIN = process.env.CORS_ORIGIN || "http://localhost:5173";
const UPLOAD_DIR = process.env.UPLOAD_DIR || "uploads";

// --- middleware
app.use(
  cors({
    origin: CORS_ORIGIN,
    credentials: true,
  })
);
app.use(cookieParser());
app.use(morgan("dev"));

// JSON parser for non-multipart routes
app.use(express.json({ limit: "1mb" }));

// serve uploaded images (e.g. /uploads/repairs/<id>/<file>.jpg)
app.use(
  "/uploads",
  express.static(path.resolve(UPLOAD_DIR), {
    maxAge: "7d",
    setHeaders(res) {
      // allow images to be embedded across origins if needed
      res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
  })
);

// --- health: DB ping
app.get("/db-check", async (_req, res) => {
  try {
    const now = await testDbConnection();
    res.json({ ok: true, now });
  } catch (err) {
    console.error("DB error:", err.message);
    res.status(500).json({ ok: false, error: err.message });
  }
});

// --- routes
app.use("/api/auth", authRouter);
app.use("/api/repairs", repairsRouter); // ⬅️ new repairs endpoints

// --- error handler (keeps responses consistent)
app.use((err, _req, res, _next) => {
  console.error(err);
  // multer errors (from uploads)
  if (err?.code === "LIMIT_FILE_SIZE") {
    return res
      .status(413)
      .json({ ok: false, error: "Image too large (max 6MB each)" });
  }
  if (err?.name === "MulterError") {
    return res
      .status(400)
      .json({ ok: false, error: err.message || "Upload error" });
  }
  res.status(500).json({ ok: false, error: "Server error" });
});

// --- start
app.listen(PORT, () => {
  console.log(`➡️  Server running at http://localhost:${PORT}`);
});
