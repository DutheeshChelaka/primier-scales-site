// node scripts/init-jobs.js
import dotenv from "dotenv";
import { pool } from "../config/db.js";
dotenv.config({ path: ".env.development" });

const sql = `
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'job_service') THEN
    CREATE TYPE job_service AS ENUM ('repair','battery_change');
  END IF;

  IF NOT EXISTS (SELECT 1 FROM pg_type WHERE typname = 'job_status') THEN
    CREATE TYPE job_status AS ENUM ('pending','delivered','finished');
  END IF;
END$$;

CREATE TABLE IF NOT EXISTS customers (
  id         BIGSERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  phone      TEXT NOT NULL UNIQUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS jobs (
  id            BIGSERIAL PRIMARY KEY,
  customer_id   BIGINT NOT NULL REFERENCES customers(id) ON DELETE RESTRICT,
  scale_details TEXT NOT NULL,
  complaint     TEXT,
  service       job_service NOT NULL DEFAULT 'repair',
  status        job_status  NOT NULL DEFAULT 'pending',
  price_lkr     NUMERIC(12,2) CHECK (price_lkr >= 0),
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS job_photos (
  id        BIGSERIAL PRIMARY KEY,
  job_id    BIGINT NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  path      TEXT NOT NULL,
  width     INTEGER,
  height    INTEGER,
  size_kb   INTEGER,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_jobs_created_at ON jobs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_jobs_status ON jobs(status);
`;

async function main() {
  const client = await pool.connect();
  try {
    await client.query(sql);
    console.log("✅ Jobs schema ready.");
  } finally {
    client.release();
    process.exit(0);
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
