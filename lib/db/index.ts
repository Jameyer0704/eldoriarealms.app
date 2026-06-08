import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as schema from './schema'
// Node.js runtime needs a WebSocket constructor; provided natively on Vercel/Node22+.
// ws is NOT installed as a dependency — relying on native global WebSocket
// (available on Vercel Node 22+ and Node 21+ locally).
const connectionString = process.env.DATABASE_URL
if (!connectionString) throw new Error('DATABASE_URL is not set')
export const pool = new Pool({ connectionString })
export const db = drizzle(pool, { schema })
