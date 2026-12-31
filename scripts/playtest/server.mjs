/**
 * Start a local Next server for the playtest harness.
 *
 * Default: `next dev` with ELDORIA_DEV_HARNESS=1 (SQLite stand-in, no Postgres,
 * no secrets). `next start` cannot enable the harness because NODE_ENV=production
 * folds the gate off. PLAYTEST_SERVER=start is accepted only when a real
 * DATABASE_URL and QA credentials are already in the environment; the mock
 * preload still blocks provider calls.
 */
import { spawn } from "node:child_process"
import { mkdirSync, rmSync } from "node:fs"
import path from "node:path"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const host = process.env.PLAYTEST_HOST || "localhost"
const port = process.env.PLAYTEST_PORT || "3317"
const mode = process.env.PLAYTEST_SERVER === "start" ? "start" : "dev"
// Keep the SQLite file out of test-results: Playwright wipes that folder at start.
const storeDir = process.env.PLAYTEST_STORE_DIR || "/tmp/eldoria-playtest"

mkdirSync(storeDir, { recursive: true })

const mockImport = path.join(root, "scripts/playtest/mock-provider.mjs")
const env = {
  ...process.env,
  ELDORIA_PLAYTEST_MOCK: "1",
  BETTER_AUTH_URL: process.env.BETTER_AUTH_URL || `http://${host}:${port}`,
  NEXT_TELEMETRY_DISABLED: "1",
  NODE_OPTIONS: [process.env.NODE_OPTIONS, `--import=${mockImport}`].filter(Boolean).join(" "),
}

delete env.OPENAI_API_KEY
delete env.XAI_API_KEY
delete env.ANTHROPIC_API_KEY
delete env.integration_XAI_API_KEY
delete env.SKIP_DATABASE

if (mode === "dev") {
  env.NODE_ENV = "development"
  env.ELDORIA_DEV_HARNESS = "1"
  env.ELDORIA_DEV_HARNESS_STORE =
    process.env.ELDORIA_DEV_HARNESS_STORE || path.join(storeDir, "harness.sqlite")
  mkdirSync(path.dirname(env.ELDORIA_DEV_HARNESS_STORE), { recursive: true })
  // Each playtest server starts from an empty harness store so signed-in runs
  // are not stuck behind a leftover Continue campaign from the last run.
  if (!process.env.ELDORIA_DEV_HARNESS_STORE) {
    for (const suffix of ["", "-wal", "-shm"]) {
      rmSync(env.ELDORIA_DEV_HARNESS_STORE + suffix, { force: true })
    }
  }
} else {
  env.NODE_ENV = "production"
  if (!env.DATABASE_URL) {
    console.error("PLAYTEST_SERVER=start needs DATABASE_URL. Prefer next dev + ELDORIA_DEV_HARNESS=1.")
    process.exit(1)
  }
}

const nextBin = path.join(root, "node_modules/next/dist/bin/next")
const args =
  mode === "dev"
    ? [nextBin, "dev", "--webpack", "--hostname", host, "--port", String(port)]
    : [nextBin, "start", "--hostname", host, "--port", String(port)]

const child = spawn(process.execPath, args, {
  cwd: root,
  env,
  stdio: "inherit",
})

child.on("exit", (code) => process.exit(code ?? 1))
for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => {
    child.kill(signal)
  })
}
