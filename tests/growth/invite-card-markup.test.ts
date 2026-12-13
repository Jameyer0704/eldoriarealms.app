import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("invite card", () => {
  it("shares and copies with 44px targets and 16px text", () => {
    const text = read("components/growth/invite-friend-card.tsx")
    expect(text).toMatch(/min-h-11/)
    expect(text).toMatch(/text-base/)
    expect(text).toMatch(/navigator\.share/)
    expect(text).toMatch(/overflow-x-hidden/)
    expect(text).toMatch(/INVITE_CARD_TITLE/)
    expect(text).not.toMatch(/mature|nsfw|21\+|commission|payout|cash/i)
  })

  it("is mounted on the account quota block and the in-game meter", () => {
    expect(read("app/account/account-client.tsx")).toMatch(/InviteFriendCard/)
    expect(read("components/hud/quota-meter.tsx")).toMatch(/InviteFriendCard/)
    expect(read("components/game-lobby.tsx")).not.toMatch(/InviteFriendCard/)
    expect(read("app/page.tsx")).not.toMatch(/InviteFriendCard/)
    expect(read("app/pricing/pricing-client.tsx")).not.toMatch(/InviteFriendCard/)
  })
})