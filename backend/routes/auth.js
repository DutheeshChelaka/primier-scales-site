// backend/routes/auth.js
import { Router } from "express";
import argon2 from "argon2";
import jwt from "jsonwebtoken";
import { query } from "../config/db.js";

const router = Router();

const COOKIE = "pe_auth";
const ttlHours = parseInt(process.env.JWT_TTL_HOURS || "8", 10);

function signJwt(payload) {
  return jwt.sign(payload, process.env.JWT_SECRET, {
    expiresIn: `${ttlHours}h`,
  });
}

// POST /api/auth/login  { username, password }
router.post("/login", async (req, res) => {
  try {
    const { username, password } = req.body || {};
    if (!username || !password) {
      return res.status(400).json({ ok: false, error: "Missing credentials" });
    }

    const { rows } = await query(
      `SELECT id, username, password_hash FROM users WHERE username = $1`,
      [String(username).toLowerCase()]
    );
    const user = rows[0];
    if (!user)
      return res.status(401).json({ ok: false, error: "Invalid credentials" });

    const valid = await argon2.verify(user.password_hash, password);
    if (!valid)
      return res.status(401).json({ ok: false, error: "Invalid credentials" });

    const token = signJwt({ sub: String(user.id), uname: user.username });
    const isProd = process.env.NODE_ENV === "production";

    res.cookie(COOKIE, token, {
      httpOnly: true,
      secure: isProd, // true on HTTPS/prod
      sameSite: "lax",
      maxAge: 1000 * 60 * 60 * ttlHours,
      path: "/",
    });

    return res.json({
      ok: true,
      user: { id: user.id, username: user.username },
    });
  } catch (e) {
    console.error(e);
    return res.status(500).json({ ok: false, error: "Server error" });
  }
});

// GET /api/auth/me  — check cookie/session
router.get("/me", (req, res) => {
  const token = req.cookies?.[COOKIE];
  if (!token) return res.json({ ok: true, user: null });
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    return res.json({
      ok: true,
      user: { id: decoded.sub, username: decoded.uname },
    });
  } catch {
    return res.json({ ok: true, user: null });
  }
});

// POST /api/auth/logout
router.post("/logout", (_req, res) => {
  res.clearCookie(COOKIE, { path: "/" });
  res.json({ ok: true });
});

export default router;
