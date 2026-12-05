import pg from "pg";
import { env } from "./env.js";

const { Pool } = pg;

if (!env.databaseUrl) {
  console.error(
    "DATABASE_URL is missing. Copy Backend/.env.example to Backend/.env and set it.",
  );
  process.exit(1);
}

const needsSsl =
  env.pgSsl || /neon\.tech|render\.com|sslmode=require/i.test(env.databaseUrl);

export const pool = new Pool({
  connectionString: env.databaseUrl,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
});
