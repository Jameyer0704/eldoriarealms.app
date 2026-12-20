import { fork } from "node:child_process"
import { once } from "node:events"
import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from "node:fs"
import { tmpdir } from "node:os"
import path from "node:path"
import { syntheticExploreRooms } from "../fixtures/explore-rooms"

// Run the built app against real files in a disposable content root. The
// existing journey server supplies an offline narrator and blocks other fetches.
export async function withBrokenSceneBatch(
  port: number,
  scope: "partial" | "whole",
  run: (repair: () => void) => Promise<void>,
) {
  const database = new URL(process.env.DATABASE_URL ?? "about:blank")
  if (
    !["postgres:", "postgresql:"].includes(database.protocol) ||
    database.hostname !== "127.0.0.1" ||
    database.pathname !== "/eldoria_test" ||
    database.search
  )
    throw Error("Use the disposable loopback eldoria_test database")

  const cwd = mkdtempSync(path.join(tmpdir(), "eldoria-scene-batch-"))
  try {
    for (const dir of [".next", "node_modules", "public"]) {
      symlinkSync(path.resolve(dir), path.join(cwd, dir), "junction")
    }
    const locations = path.join(cwd, "content", "eldoria", "locations")
    mkdirSync(locations, { recursive: true })
    const rooms = syntheticExploreRooms()
    const affected = (id: string) => scope === "whole" || id === "loc-moon-garden"
    const damaged = path.join(locations, "batch-01-harbor.json")
    const complete = JSON.stringify(rooms.filter((room) => affected(room.id)))
    writeFileSync(damaged, complete.slice(0, -1))
    writeFileSync(
      path.join(locations, "batch-02-later.json"),
      JSON.stringify(rooms.filter((room) => !affected(room.id))),
    )
    const server = fork(path.resolve("tests/postgres/journey-server.mjs"), [], {
      cwd,
      env: {
        NODE_ENV: "production",
        PATH: process.env.PATH,
        DATABASE_URL: database.href,
        NEXT_PUBLIC_APP_URL: `http://127.0.0.1:${port}`,
        PORT: String(port),
        NEXT_TELEMETRY_DISABLED: "1",
      },
    })
    const stopped = once(server, "exit")
    try {
      const [ready] = await Promise.race([once(server, "message"), stopped])
      if (ready !== "ready") throw Error("Offline journey server did not start")
      await run(() => writeFileSync(damaged, complete))
    } finally {
      if (server.connected) server.disconnect()
      await stopped
    }
  } finally {
    rmSync(cwd, { recursive: true, force: true })
  }
}
