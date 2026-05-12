import { spawn } from "node:child_process"
import { setTimeout as delay } from "node:timers/promises"
import path from "node:path"

const defaultBaseUrl = "http://127.0.0.1:3100"
const baseUrl = process.env.PLAYWRIGHT_BASE_URL || defaultBaseUrl
const shouldStartServer = !process.env.PLAYWRIGHT_BASE_URL
let serverProcess

function run(command, args, options = {}) {
  return spawn(command, args, {
    stdio: "inherit",
    shell: false,
    ...options,
  })
}

function waitForExit(child) {
  return new Promise((resolve) => {
    child.once("exit", (code) => resolve(code ?? 1))
    child.once("error", () => resolve(1))
  })
}

async function waitForServer(url, timeoutMs = 120_000) {
  const deadline = Date.now() + timeoutMs

  while (Date.now() < deadline) {
    try {
      const response = await fetch(url, { cache: "no-store" })
      if (response.status < 500) {
        return
      }
    } catch {
      // The dev server is still starting.
    }

    await delay(500)
  }

  throw new Error(`Timed out waiting for ${url}`)
}

function stopServer() {
  if (!serverProcess || serverProcess.killed) {
    return Promise.resolve()
  }

  if (process.platform === "win32") {
    const taskkill = spawn("taskkill", ["/pid", String(serverProcess.pid), "/T", "/F"], {
      stdio: "ignore",
      shell: false,
    })
    return waitForExit(taskkill)
  }

  try {
    process.kill(-serverProcess.pid, "SIGTERM")
  } catch {
    serverProcess.kill("SIGTERM")
  }

  return Promise.resolve()
}

process.once("SIGINT", async () => {
  await stopServer()
  process.exit(130)
})

process.once("SIGTERM", async () => {
  await stopServer()
  process.exit(143)
})

try {
  if (shouldStartServer) {
    serverProcess = run(process.execPath, [
      path.resolve("node_modules/next/dist/bin/next"),
      "dev",
      "--hostname",
      "127.0.0.1",
      "--port",
      "3100",
    ], {
      detached: process.platform !== "win32",
      env: {
        ...process.env,
        SKIP_DATABASE: "1",
      },
    })

    await waitForServer(baseUrl)
  }

  const playwright = run(process.execPath, [path.resolve("node_modules/@playwright/test/cli.js"), "test"], {
    env: {
      ...process.env,
      PLAYWRIGHT_BASE_URL: baseUrl,
    },
  })

  const code = await waitForExit(playwright)
  await stopServer()
  process.exit(code)
} catch (error) {
  console.error(error)
  await stopServer()
  process.exit(1)
}
