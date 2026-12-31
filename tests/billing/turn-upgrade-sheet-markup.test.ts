import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("turn upgrade sheet", () => {
  it("shows every catalog plan in order, the pack, and the invite card", () => {
    const src = read("components/billing/turn-upgrade-sheet.tsx")
    expect(src).toMatch(/InviteFriendCard/)
    expect(src).toMatch(/variant="account"/)
    expect(src).toMatch(/basic/)
    expect(src).toMatch(/medium/)
    expect(src).toMatch(/advanced/)
    expect(src).toMatch(/max/)
    expect(src).toMatch(/\["basic", "medium", "advanced", "max"\]/)
    expect(src).toMatch(/\/api\/billing\/checkout-session/)
    expect(src).toMatch(/CheckoutDualConsent/)
    expect(src).toMatch(/usPurchasesAllowed/)
    expect(src).toMatch(/kind: "plan"/)
    expect(src).toMatch(/kind: "pack"/)
    expect(src).toMatch(/\/signup/)
    expect(src).toMatch(/\/pricing/)
    expect(src).toMatch(/min-h-11/)
    expect(src).toMatch(/safe-area-inset-bottom/)
    expect(src).toMatch(/side="bottom"/)
    expect(src).not.toMatch(/mature|nsfw|21\+/i)
    expect(src).not.toMatch(/only \d+ left|expires in|hurry|countdown/i)
  })

  it("opens from the game board instead of the old modal mount", () => {
    const board = read("components/game-board.tsx")
    const sheet = read("components/play/play-upgrade-sheet.tsx")
    expect(board).toMatch(/PlayUpgradeSheet/)
    expect(sheet).toMatch(/TurnUpgradeSheet/)
    expect(sheet).toMatch(/shouldOfferTurnRefill/)
    expect(sheet).toMatch(/eld-turn-sheet:/)
    expect(sheet).toMatch(/payer === "host"/)
    expect(board).not.toMatch(/<InGameUpgradeModal/)
  })
})
