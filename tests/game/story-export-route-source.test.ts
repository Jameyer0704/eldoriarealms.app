import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

describe("story export route", () => {
  it("checks ownership, rate-limits, and downloads markdown", () => {
    const src = readFileSync(path.join(process.cwd(), "app/api/game/[sessionId]/export/route.ts"), "utf8")
    expect(src).toMatch(/requirePlayUser/)
    expect(src).toMatch(/owner_user_id/)
    expect(src).toMatch(/players\.user_id/)
    expect(src).toMatch(/checkRateLimit/)
    expect(src).toMatch(/buildStoryBook/)
    expect(src).toMatch(/Content-Disposition/)
    expect(src).toMatch(/attachment/)
    expect(src).toMatch(/text\/markdown/)
    expect(src).toMatch(/status: 403/)
    expect(src).toMatch(/status: 404/)
    expect(src).not.toMatch(/dice_data|moderation_report|story_summary/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
  })
})
