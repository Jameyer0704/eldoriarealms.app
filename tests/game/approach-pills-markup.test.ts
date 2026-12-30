import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("approach pills and d20 banner markup", () => {
  it("matches the mobile pill and banner contract", () => {
    const pills = fs.readFileSync("components/game/approach-pills.tsx", "utf8")
    expect(pills).toMatch(/Bold/)
    expect(pills).toMatch(/Charming/)
    expect(pills).toMatch(/Cautious/)
    expect(pills).toMatch(/Tender/)
    expect(pills).toMatch(/Witty/)
    expect(pills).toMatch(/aria-pressed/)
    expect(pills).toMatch(/min-h-11/)
    expect(pills).toMatch(/flex flex-wrap/)
    expect(pills).not.toMatch(/overflow-x-auto/)
    expect(pills).toMatch(/min-w-0/)
    expect(pills).not.toMatch(/mature|nsfw|21\+/i)

    const banner = fs.readFileSync("components/game/d20-roll-banner.tsx", "utf8")
    expect(banner).toMatch(/role="status"/)
    expect(banner).toMatch(/aria-live="polite"/)
    expect(banner).toMatch(/Dismiss/)
    expect(banner).toMatch(/min-h-11/)
    expect(banner).not.toMatch(/AUTO_DISMISS|14_000|setTimeout/)
    expect(banner).not.toMatch(/playSfx|playDiceSfx/)
    expect(banner).not.toMatch(/mature|nsfw|21\+/i)
  })
})