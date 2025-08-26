// backend/scripts/init-db.js
import dotenv from "dotenv";
dotenv.config({
  path:
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : ".env.development",
});

import { initSchema } from "../config/db.js";

try {
  await initSchema();
  console.log("✅ users table is ready");
  process.exit(0);
} catch (e) {
  console.error("❌ init-db error:", e);
  process.exit(1);
}
