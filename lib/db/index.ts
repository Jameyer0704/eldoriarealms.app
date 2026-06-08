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

const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL is not set')

export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
