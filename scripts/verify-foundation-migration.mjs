import { neon } from "@neondatabase/serverless"
import { getDatabaseUrl } from "./env-loader.mjs"

const databaseUrl = getDatabaseUrl()

if (!databaseUrl) {
  console.error("DATABASE_URL, POSTGRES_URL, or DATABASE_URL_UNPOOLED must be set.")
  process.exit(1)
}

const sql = neon(databaseUrl)

const checks = [
  {
    name: "migration marker",
    query: "SELECT 1 FROM schema_migrations WHERE id = '005_overhaul_foundation'",
  },
  {
    name: "engine output table",
    query: "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'game_engine_outputs'",
  },
  {
    name: "AI audit table",
    query: "SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'ai_audit_log'",
  },
  {
    name: "session ownership and token columns",
    query: `
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'game_sessions'
        AND column_name IN ('owner_user_id', 'invite_token', 'content_mode')
      GROUP BY table_name
      HAVING count(*) = 3
    `,
  },
  {
    name: "player ownership and token columns",
    query: `
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'players'
        AND column_name IN ('user_id', 'player_token')
      GROUP BY table_name
      HAVING count(*) = 2
    `,
  },
  {
    name: "game event engine output column",
    query: `
      SELECT 1
      FROM information_schema.columns
      WHERE table_schema = 'public'
        AND table_name = 'game_events'
        AND column_name = 'engine_output_id'
    `,
  },
  {
    name: "token backfill marker",
    query: "SELECT 1 FROM schema_migrations WHERE id = '006_backfill_access_tokens'",
  },
  {
    name: "all sessions have invite tokens",
    query: "SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM game_sessions WHERE invite_token IS NULL)",
  },
  {
    name: "all players have player tokens",
    query: "SELECT 1 WHERE NOT EXISTS (SELECT 1 FROM players WHERE player_token IS NULL)",
  },
]

for (const check of checks) {
  const rows = await sql.query(check.query, [])
  if (rows.length === 0) {
    console.error(`Verification failed: ${check.name}`)
    process.exit(1)
  }

  console.log(`Verified: ${check.name}`)
}

console.log("Foundation migration verification passed.")
