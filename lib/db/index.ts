import { Pool, neonConfig } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import ws from 'ws'
import * as schema from './schema'

// The Neon serverless driver speaks to Postgres over WebSockets. In the Node.js
// runtime (used by this app's server actions and route handlers) we must supply
// a WebSocket implementation. Using the `ws` package unconditionally is robust
// across every Node version and Vercel runtime, rather than depending on a
// native global `WebSocket` that only exists on Node 21+/22+.
neonConfig.webSocketConstructor = ws

// Do NOT throw if DATABASE_URL is unset: `next build` evaluates this module while
// collecting page data in environments (e.g. CI) that have no DB credentials. The
// pool connects lazily, so construction is safe; a missing URL fails at query time.
//
// Pool sizing: each serverless invocation gets its own pool, so keep it small —
// Neon's connection budget is shared across all concurrent lambdas. Idle
// connections are released quickly so frozen lambdas don't pin them.
export const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  max: 5,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
})
export const db = drizzle(pool, { schema })
