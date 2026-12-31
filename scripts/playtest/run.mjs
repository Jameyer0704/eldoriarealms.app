/**
 * Automated playtest harness.
 *
 *   node scripts/playtest/run.mjs
 *   node scripts/playtest/run.mjs --project=desktop-guest
 *
 * Starts next dev with the offline mock unless PLAYWRIGHT_BASE_URL is set.
 * Never calls OpenAI. Does not add CI.
 */
import { spawn } from "node:child_process"
import { mkdirSync, writeFileSync } from "node:fs"
import path from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import { fileURLToPath } from "node:url"

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..")
const host = process.env.PLAYTEST_HOST || "localhost"
const port = process.env.PLAYTEST_PORT || "3317"
const defaultBase = `http://${host}:${port}`
const baseUrl = process.env.PLAYWRIGHT_BASE_URL || defaultBase
const shouldStart = !process.env.PLAYWRIGHT_BASE_URL
const artifacts = path.join(root, "test-results", "playtest-artifacts")

mkdirSync(artifacts, { recursive: true })

function run(command, args, options = {}) {
  return spawn(command, args, { stdio: "inherit", shell: false, ...options })
}

function waitForExit(child) {
  return new Promise((resolve) => {
    child.once("exit", (code) => resolve(code ?? 1))
    child.once("error", () => resolve(1))
  })
}

async function waitForServer(url, timeoutMs = 180_000) {
  const deadline = Date.now() + timeoutMs
  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { cache: "no-store" })
      if (response.status < 500) return
    } catch {
      // still booting
    }
    await delay(400)
  }
  throw new Error(`Timed out waiting for ${url}`)
}

function stopServer(child) {
  if (!child || child.killed) return Promise.resolve()
  try {
    process.kill(-child.pid, "SIGTERM")
  } catch {
    child.kill("SIGTERM")
  }
  return Promise.resolve()
}

let server
process.once("SIGINT", async () => {
  await stopServer(server)
  process.exit(130)
})
process.once("SIGTERM", async () => {
  await stopServer(server)
  process.exit(143)
})

try {
  if (shouldStart) {
    server = run(process.execPath, [path.join(root, "scripts/playtest/server.mjs")], {
      cwd: root,
      detached: process.platform !== "win32",
      env: process.env,
    })
    await waitForServer(baseUrl)
    const harness = await fetch(new URL("/api/dev-harness", baseUrl), { cache: "no-store" })
    if (!harness.ok) {
      throw new Error(
        `Dev harness is off at ${baseUrl}. Playtests need next dev + ELDORIA_DEV_HARNESS=1.`,
      )
    }
  }

  const playwrightArgs = [
    path.join(root, "node_modules/@playwright/test/cli.js"),
    "test",
    "--config",
    path.join(root, "playwright.config.ts"),
    ...process.argv.slice(2),
  ]
  if (!process.argv.slice(2).some((arg) => arg.startsWith("--project"))) {
    playwrightArgs.push(
      "--project=desktop-guest",
      "--project=desktop-signed-in",
      "--project=phone-guest",
      "--project=phone-signed-in",
    )
  }

  const playwright = run(process.execPath, playwrightArgs, {
    cwd: root,
    env: {
      ...process.env,
      PLAYWRIGHT_BASE_URL: baseUrl,
      PLAYTEST: "1",
      PLAYTEST_ARTIFACTS: artifacts,
    },
  })
  const code = await waitForExit(playwright)
  writeFileSync(
    path.join(artifacts, "last-run.json"),
    JSON.stringify({ baseUrl, exitCode: code, finishedAt: new Date().toISOString() }, null, 2),
  )
  await stopServer(server)
  process.exit(code)
} catch (error) {
  console.error(error)
  await stopServer(server)
  process.exit(1)
}
