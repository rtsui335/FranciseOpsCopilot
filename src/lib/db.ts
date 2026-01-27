import { Pool } from "pg";

let pool: Pool | null = null;

export function getPool() {
  if (pool) return pool;

  const dbUrl = process.env.DATABASE_URL?.trim();
  if (!dbUrl) throw new Error("Missing DATABASE_URL");

  pool = new Pool({
    connectionString: dbUrl,
    ssl: {
      rejectUnauthorized: false,  
      requestCert: false,
    },
  });

  return pool;
}

