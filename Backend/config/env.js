import "dotenv/config";

const origins = (process.env.CLIENT_ORIGIN || "http://localhost:5173")
  .split(",")
  .map((origin) => origin.trim())
  .filter(Boolean);

export const env = {
  port: Number(process.env.PORT) || 4000,
  origins,
  databaseUrl: process.env.DATABASE_URL,
  pgSsl: process.env.PGSSL === "true",
};
