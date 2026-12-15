import { AsyncLocalStorage } from "node:async_hooks"
import { execFileSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, mkdtempSync, realpathSync, rmSync, writeFileSync, unlinkSync } from "node:fs"
import { createServer } from "node:net"
import { dirname, join, resolve } from "node:path"
import { setTimeout as delay } from "node:timers/promises"
import { fileURLToPath } from "node:url"
import { drizzle } from "drizzle-orm/node-postgres"
import pg from "pg"

// This opt-in harness never accepts a connection string, external host, existing
// cluster or data directory. Its Windows binary lives outside the app install.
const scratch = realpathSync(fileURLToPath(new URL("../../../", import.meta.url)))
const bin = join(scratch, "pg-tools/node_modules/@embedded-postgres/windows-x64/native/bin")
const host = "127.0.0.1"

export async function freePort() {
  const probe = createServer()
  return new Promise((accept, reject) => {
    probe.once("error", reject)
    probe.listen(0, host, () => {
      const { port } = probe.address()
      probe.close(() => accept(port))
    })
  })
}

export async function openLocalCluster({ browser = false } = {}) {
  const port = await freePort()
  const directory = mkdtempSync(join(scratch, "eldoria-test-"))
  const data = join(directory, "data")
  const password = randomBytes(32).toString("hex")
  const user = "eldoria_fixture"
  const env = Object.fromEntries(
    Object.entries(process.env).filter(([key]) =>
      /^(SystemRoot|windir|ComSpec|TEMP|TMP|PATH|USERPROFILE|APPDATA|LOCALAPPDATA)$/i.test(key),
    ),
  )
  function run(command, args) {
    execFileSync(join(bin, command + ".exe"), args, {
      cwd: directory,
      windowsHide: true,
      timeout: 30000,
      env,
      stdio: command === "pg_ctl" ? "ignore" : "pipe",
    })
  }
  let started = false
  const clients = []
  async function close() {
    await Promise.allSettled(clients.map((client) => client.end()))
    if (started || existsSync(join(data, "postmaster.pid")))
      run("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"])
    // Only the directory just created by this process, and only after shutdown.
    // Windows can briefly retain a handle even after pg_ctl confirms shutdown.
    for (let attempt = 0; attempt < 4; attempt++) {
      if (!existsSync(directory)) return
      if (
        dirname(directory) !== scratch ||
        realpathSync(directory) !== resolve(directory) ||
        existsSync(join(data, "postmaster.pid"))
      ) {
        throw new Error("Unexpected temporary PostgreSQL directory or active database")
      }
      try {
        rmSync(directory, { recursive: true, maxRetries: 3, retryDelay: 100 })
        return
      } catch (error) {
        if (attempt === 3 || !["EPERM", "EBUSY", "ENOTEMPTY"].includes(error.code)) throw error
        await delay(250 * (attempt + 1))
      }
    }
  }
  try {
    const seed = join(directory, "temporary-seed")
    writeFileSync(seed, password + "\n", { flag: "wx", mode: 0o600 })
    try {
      run("initdb", [
        "-D",
        data,
        "-U",
        user,
        "--pwfile=" + seed,
        "--auth=scram-sha-256",
        "--encoding=UTF8",
        "--locale=C",
        "--no-sync",
      ])
    } finally {
      unlinkSync(seed)
    }
    run("pg_ctl", [
      "-D",
      data,
      "-l",
      join(directory, "server.log"),
      "-o",
      `-h ${host} -p ${port} -c shared_buffers=16MB -c max_connections=${browser ? 24 : 8} -c timezone=UTC`,
      "-w",
      "start",
    ])
    started = true
    const ids = []
    for (const label of ["reader", "returning", "gate"]) {
      // A one-connection pool queues concurrent statements and reserves its
      // backend across each transaction, unlike sharing a single pg.Client.
      const client = new pg.Pool({
        host,
        port,
        user,
        password,
        database: "postgres",
        ssl: false,
        application_name: "eldoria_" + label,
        connectionTimeoutMillis: 5000,
        statement_timeout: 10000,
        lock_timeout: 8000,
        max: 1,
        idleTimeoutMillis: 0,
      })
      clients.push(client)
      const { rows } = await client.query("select pg_backend_pid() as id")
      ids.push(rows[0].id)
    }
    const [first, second, gate] = clients
    if (new Set(ids).size !== 3 || !ids.every(Number.isInteger))
      throw new Error("Expected three PostgreSQL backends")
    const handles = [drizzle(first), drizzle(second)]
    const lane = new AsyncLocalStorage()
    const db = new Proxy(handles[0], {
      get(_target, prop) {
        const handle = handles[lane.getStore() ?? 0]
        const value = handle[prop]
        return typeof value === "function" ? value.bind(handle) : value
      },
    })

    // Hold the target row until both real client requests are waiting on a
    // PostgreSQL lock. A purely sequential Promise.all cannot pass this test.
    async function compete(sessionId, target, left, right) {
      await gate.query("BEGIN")
      let pending
      let blocked = false
      try {
        const query =
          target === "seat"
            ? "SELECT id FROM players WHERE session_id = $1 FOR UPDATE"
            : "SELECT id FROM game_sessions WHERE id = $1 FOR UPDATE"
        const lock = await gate.query(query, [sessionId])
        if (lock.rowCount !== 1) throw new Error("Missing fixture row")
        pending = Promise.allSettled([lane.run(0, left), lane.run(1, right)])
        const until = Date.now() + 4000
        while (Date.now() < until) {
          const result = await gate.query(
            "SELECT cardinality(pg_blocking_pids($1)) > 0 AND cardinality(pg_blocking_pids($2)) > 0 AS blocked",
            ids.slice(0, 2),
          )
          if (result.rows[0].blocked) {
            blocked = true
            break
          }
          await delay(15)
        }
      } finally {
        await gate.query("ROLLBACK")
      }
      const outcomes = await pending
      for (const outcome of outcomes) if (outcome.status === "rejected") throw outcome.reason
      if (!blocked) throw new Error("The two requests never contended for a database lock")
      return outcomes.map((outcome) => outcome.value)
    }
    return {
      db,
      close,
      ...(browser
        ? { appUrl: () => `postgres://${user}:${password}@${host}:${port}/postgres` }
        : {}),
      compete,
      second: (task) => lane.run(1, task),
      exec: (query) => first.query(query),
    }
  } catch (error) {
    try {
      await close()
    } catch (cleanup) {
      throw new AggregateError([error, cleanup], "Fixture startup and cleanup failed")
    }
    throw error
  }
}
