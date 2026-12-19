import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("location scene markup", () => {
  it("wires header, presence, chips, and touch targets", () => {
    const css = read("components/locations/locations.module.css")
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/flex-wrap:\s*wrap/)
    const scene = read("components/locations/location-scene.tsx")
    expect(scene).toMatch(/LocationHeader/)
    expect(scene).toMatch(/RoomActionChips/)
    expect(scene).toMatch(/ExitChips/)
    const actions = read("components/locations/room-action-chips.tsx")
    expect(actions).toMatch(/Here you can/)
    const exits = read("components/locations/exit-chips.tsx")
    expect(exits).toMatch(/Ways out/)
    expect(exits).toMatch(/disabled=\{disabled\}/)
    const header = read("components/locations/location-header.tsx")
    expect(header).toMatch(/timeLabel/)
  })

  it("does not render hidden exits in exit chips", () => {
    const exits = read("components/locations/exit-chips.tsx")
    expect(exits).not.toMatch(/hidden/)
    expect(read("lib/game/room-actions.ts")).toMatch(/isExitRevealed/)
  })
})