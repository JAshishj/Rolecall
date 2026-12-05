import 'dotenv/config'
import pg from 'pg'

const { Pool } = pg

if (!process.env.DATABASE_URL) {
  console.error('DATABASE_URL is missing. Copy server/.env.example to server/.env and set it.')
  process.exit(1)
}

const connectionString = process.env.DATABASE_URL
const needsSsl =
  process.env.PGSSL === 'true' ||
  /neon\.tech|render\.com|sslmode=require/i.test(connectionString)

export const pool = new Pool({
  connectionString,
  ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
})
