import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

if (!process.env.DATABASE_URL) {
  try {
    if (typeof process.loadEnvFile === "function") {
      process.loadEnvFile(".env");
    }
  } catch {
    // Ignore when .env is absent in hosted environments
  }
}

const connectionString = process.env.DATABASE_URL;

if (!connectionString) {
  throw new Error("DATABASE_URL is not configured in environment variables.");
}

const requiresSsl =
  connectionString.includes("neon.tech") ||
  connectionString.includes("sslmode=require");

const globalForDb = globalThis as unknown as {
  jbPgPool?: Pool;
};

export const pool =
  globalForDb.jbPgPool ??
  new Pool({
    connectionString,
    max: 10,
    ssl: requiresSsl
      ? process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === "false"
        ? { rejectUnauthorized: false }
        : true
      : undefined,
  });

globalForDb.jbPgPool = pool;

export const db = drizzle(pool, { schema });
export * from "./schema";
