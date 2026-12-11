import { loadEnvConfig } from "@next/env"
import { defineConfig } from "drizzle-kit"
import { normalizePostgresConnectionString } from "./lib/db/connection-string"

loadEnvConfig(process.cwd())

const connectionString = process.env.DATABASE_URL_UNPOOLED

if (!connectionString) {
  throw new Error(
    "DATABASE_URL_UNPOOLED is required to run Drizzle Kit migrations."
  )
}

export default defineConfig({
  schema: "./lib/db/schema.ts",
  dialect: "postgresql",
  schemaFilter: ["public"],
  dbCredentials: {
    url: normalizePostgresConnectionString(connectionString),
  },
})
