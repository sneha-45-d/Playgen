import "server-only"

import { schema } from "./schema"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

const connectionString = process.env.DATABASE_URL

if (!connectionString) {
  throw new Error("DATABASE_URL is required to connect to the database.")
}

const globalForDb = globalThis as typeof globalThis & {
  pgPool?: Pool
}

const pool = globalForDb.pgPool ?? new Pool({ connectionString })

if (process.env.NODE_ENV !== "production") {
  globalForDb.pgPool = pool
}

export const db = drizzle(pool, { schema })
