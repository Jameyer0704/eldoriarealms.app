import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless"
import { Pool as PgPool } from "pg"
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres"
import ws from "ws"
import * as schema from "./schema"

// The Neon serverless driver speaks to Neon over WebSockets. A normal Postgres
// URL (local dev, CI, any non-Neon host) does not speak that protocol, so those
// connections use node-postgres instead. Production Neon URLs stay on the
// websocket driver.
neonConfig.webSocketConstructor = ws

const connectionString = process.env.DATABASE_URL

function isNeonUrl(url: string | undefined): boolean {
  if (!url) return true
  try {
    return new URL(url).hostname.endsWith("neon.tech")
  } catch {
    return true
  }
}

function createDatabase() {
  if (isNeonUrl(connectionString)) {
    const pool = new NeonPool({
      connectionString,
      max: 5,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 10_000,
    })
    return drizzleNeon(pool, { schema })
  }

  const pool = new PgPool({
    connectionString,
    max: 5,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 10_000,
  })
  return drizzlePg(pool, { schema })
}

// Do NOT throw if DATABASE_URL is unset: `next build` evaluates this module while
// collecting page data in environments (e.g. CI) that have no DB credentials. The
// pool connects lazily, so construction is safe; a missing URL fails at query time.
export const db = createDatabase()
