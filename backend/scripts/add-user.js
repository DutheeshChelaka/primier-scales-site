// backend/scripts/add-user.js
import dotenv from "dotenv";
dotenv.config({
  path:
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : ".env.development",
});

import argon2 from "argon2";
import { query } from "../config/db.js";

const [, , username, plainPassword] = process.argv;

if (!username || !plainPassword) {
  console.log("Usage: node scripts/add-user.js <username_or_email> <password>");
  process.exit(1);
}

try {
  const hash = await argon2.hash(plainPassword, { type: argon2.argon2id });
  await query(
    `INSERT INTO users (username, password_hash)
     VALUES ($1, $2)
     ON CONFLICT (username) DO UPDATE SET password_hash = EXCLUDED.password_hash`,
    [username.toLowerCase(), hash]
  );
  console.log(`✅ User saved/updated: ${username}`);
  process.exit(0);
} catch (e) {
  console.error("❌ add-user error:", e.message);
  process.exit(1);
}
