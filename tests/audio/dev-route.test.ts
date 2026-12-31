import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

describe("dev audio board route", () => {
  it("gates the board to non-production and noindexes it", () => {
    const page = readFileSync(join(process.cwd(), "app/dev/audio/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
  })

  it("exposes the event API and look A controls on the board", () => {
    const board = readFileSync(join(process.cwd(), "app/dev/audio/audio-board.tsx"), "utf8")
    expect(board).toMatch(/audio\.emit\(/)
    expect(board).toMatch(/combat:hit/)
    expect(board).toMatch(/ui:dice/)
    expect(board).toMatch(/footstep:wood/)
    expect(board).toMatch(/loc-harbor-docks/)
    expect(board).toMatch(/useAudio/)
  })
})
