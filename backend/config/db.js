import pg from "pg";
import dotenv from "dotenv";

dotenv.config({
  path:
    process.env.NODE_ENV === "production"
      ? ".env.production"
      : ".env.development",
});

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl:
    process.env.NODE_ENV === "production"
      ? { rejectUnauthorized: false }
      : false,
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
});

export async function query(text, params) {
  const start = Date.now();
  const res = await pool.query(text, params);
  const duration = Date.now() - start;
  if (process.env.NODE_ENV !== "production") {
    console.log("SQL", { text, duration: `${duration}ms`, rows: res.rowCount });
  }
  return res;
}

export async function testDbConnection() {
  const { rows } = await query("SELECT NOW() AS now");
  return rows[0];
}

export async function healthCheck() {
  try {
    await pool.query("SELECT 1");
    return true;
  } catch (e) {
    console.error("DB health check failed:", e.message);
    return false;
  }
}

export async function initSchema() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      created_at TIMESTAMPTZ DEFAULT now()
    )
  `);
}

process.on("SIGINT", async () => {
  await pool.end();
  process.exit(0);
});
