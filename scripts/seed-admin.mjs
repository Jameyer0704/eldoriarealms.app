// Seed the administrator account ("Admin" / password from ADMIN_PASSWORD or
// the documented default) against a running deployment, then grant the admin
// role directly in the database. Idempotent.
//
// Usage: node scripts/seed-admin.mjs [baseUrl]
//   baseUrl defaults to the production domain.

import pg from "pg"
import { loadEnvFile } from "./env-loader.mjs"

loadEnvFile()

const BASE_URL = process.argv[2] ?? "https://v0-dungeons-and-dragons-game-silk.vercel.app"
const ADMIN_EMAIL = "admin@users.eldoria.app"
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? "Admin123"

const res = await fetch(`${BASE_URL}/api/auth/sign-up/email`, {
  method: "POST",
  headers: { "Content-Type": "application/json", Origin: BASE_URL },
  body: JSON.stringify({ name: "Admin", email: ADMIN_EMAIL, password: ADMIN_PASSWORD }),
})

if (res.ok) {
  console.log("admin account created")
} else {
  const body = await res.text()
  if (/exist/i.test(body)) {
    console.log("admin account already exists")
  } else {
    console.error(`sign-up failed (${res.status}): ${body.slice(0, 200)}`)
    process.exit(1)
  }
}

const client = new pg.Client({ connectionString: process.env.DATABASE_URL })
await client.connect()
const result = await client.query(`UPDATE "user" SET role = 'admin' WHERE email = $1`, [ADMIN_EMAIL])
await client.end()
console.log(`role granted (rows updated: ${result.rowCount})`)
