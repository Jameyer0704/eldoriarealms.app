import { Pool as NeonPool, neonConfig } from "@neondatabase/serverless"
import { drizzle as drizzleNeon } from "drizzle-orm/neon-serverless"
import { Pool as PgPool } from "pg"
import { drizzle as drizzlePg } from "drizzle-orm/node-postgres"
import ws from "ws"
import * as schema from "./schema"
import { ensureHarnessLocalSecrets, isDevHarnessEnabled, devHarnessStorePath } from "@/lib/dev-harness/gate"
import { createHarnessDb } from "@/lib/dev-harness/sqlite-db"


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
/**
 * Dev-only local play harness: ELDORIA_DEV_HARNESS=1 outside production swaps
 * Postgres for an in-process SQLite stand-in (lib/dev-harness). With the flag
 * off this is exactly the Postgres client.
 */
function createHarnessDatabase() {
  ensureHarnessLocalSecrets()
  // Next dev can evaluate server modules in more than one bundle. Share one
  // synthetic store across those bundles in the same process.
  const g = globalThis as typeof globalThis & {
    __eldoriaDevHarnessDb?: ReturnType<typeof createHarnessDb>
  }
  if (g.__eldoriaDevHarnessDb && process.env.NODE_ENV !== "test") {
    return g.__eldoriaDevHarnessDb as unknown as ReturnType<typeof createDatabase>
  }
  const harness = createHarnessDb(devHarnessStorePath())
  if (process.env.NODE_ENV !== "test") g.__eldoriaDevHarnessDb = harness
  const realExecute = harness.execute.bind(harness)
  // node-postgres/neon resolve db.execute() to a result with `.rows`; pg-proxy
  // resolves to the bare row array. Match the Postgres shape.
  harness.execute = (async (query: unknown) => {
    const rows = (await realExecute(query as never)) as unknown
    return Array.isArray(rows) ? { rows, rowCount: rows.length } : rows
  }) as typeof harness.execute
  return harness as unknown as ReturnType<typeof createDatabase>
}

export const db = isDevHarnessEnabled() ? createHarnessDatabase() : createDatabase()
