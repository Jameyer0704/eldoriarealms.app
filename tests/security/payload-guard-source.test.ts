import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("payload guard wiring", () => {
  it("caps the DM stream before the model branch", () => {
    const src = read("app/api/dm/stream/route.ts")
    expect(src).toMatch(/readBoundedJson/)
    expect(src).toMatch(/DM_STREAM_MAX_BYTES/)
    expect(src).toMatch(/parseDmStreamFields/)
    expect(src).toMatch(/rejectCrossOrigin/)
    expect(src).not.toMatch(/req\.json\(/)
    expect(src.indexOf("rejectCrossOrigin")).toBeLessThan(src.indexOf("readBoundedJson"))
    expect(src).toMatch(/Payload too large/)
  })

  it("caps broadcast and does not return internal error text", () => {
    const src = read("app/api/game/[sessionId]/broadcast/route.ts")
    expect(src).toMatch(/readBoundedJson/)
    expect(src).toMatch(/BROADCAST_MAX_BYTES/)
    expect(src).toMatch(/parseBroadcastFields/)
    expect(src).not.toMatch(/request\.json\(|req\.json\(/)
    expect(src).not.toMatch(/error\.message/)
    expect(src).toMatch(/Failed to broadcast event/)
    expect(src).toMatch(/Unauthorized/)
    expect(src).toMatch(/MUTED/)
    expect(src).toMatch(/KICKED/)
    expect(src).toMatch(/Payload too large/)
  })
})