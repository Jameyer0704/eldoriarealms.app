import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("account adventurer stats markup", () => {
  it("uses a 2 by 2 grid and a 44px resume link without sideways scroll", () => {
    const card = read("components/game/campaign-stats-summary.tsx")
    expect(card).toMatch(/Your story so far/)
    expect(card).toMatch(/Adventures/)
    expect(card).toMatch(/Turns played/)
    expect(card).toMatch(/Companions met/)
    expect(card).toMatch(/Milestones/)
    expect(card).toMatch(/Resume Latest Adventure/)
    expect(card).toMatch(/Start an adventure from the lobby to see it here\./)
    expect(card).toMatch(/grid-cols-2/)
    expect(card).toMatch(/min-h-\[44px\]/)
    expect(card).toMatch(/text-base/)
    expect(card).toMatch(/min-w-0/)
    expect(card).toMatch(/break-words/)
    expect(card).toMatch(/\/game\/\$\{stats\.latest\.sessionId\}/)
    expect(card).not.toMatch(/whitespace-nowrap/)
    expect(card).not.toMatch(/mature|adult|nsfw|18\+|21\+/i)
    const page = read("app/account/page.tsx")
    expect(page).toMatch(/overflow-x-hidden/)
    expect(page).toMatch(/safe-area-inset-bottom/)
    expect(page).toMatch(/owner_user_id/)
    expect(page).toMatch(/player_action/)
    expect(page).not.toMatch(/"use client"/)
    const client = read("app/account/account-client.tsx")
    const summaryAt = client.indexOf("<CampaignStatsSummary")
    const milestonesAt = client.indexOf("<MilestonesStrip")
    expect(summaryAt).toBeGreaterThan(-1)
    expect(milestonesAt).toBeGreaterThan(summaryAt)
  })
})