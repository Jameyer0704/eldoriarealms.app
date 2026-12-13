import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("player invites do not create cash liability", () => {
  const files = [
    "lib/growth/player-referral.ts",
    "app/invite/[code]/route.ts",
    "app/actions/growth-actions.ts",
  ]

  it("never writes affiliate tables or the eld_ref cookie", () => {
    for (const rel of files) {
      const text = read(rel)
      expect(text, rel).not.toMatch(/affiliate_referrals|affiliateReferrals|affiliate_clicks|affiliateClicks|eld_ref|AFFILIATE_COOKIE_NAME/)
      expect(text, rel).not.toMatch(/mature|nsfw|21\+/i)
    }
  })

  it("grants through grantCredits and records billing_events", () => {
    const text = read("lib/growth/player-referral.ts")
    expect(text).toMatch(/grantCredits/)
    expect(text).toMatch(/player-invite-rewarded:/)
    expect(text).toMatch(/eldoria/)
    expect(text).not.toMatch(/exemptFromFreePool|evaluateSpendBreaker/)
  })

  it("hooks signup and the first real turn only", () => {
    expect(read("lib/auth-server.ts")).toMatch(/rememberPlayerInvite/)
    const engine = read("app/actions/game-engine-actions.ts")
    expect(engine).toMatch(/maybeGrantPlayerReferralOnFirstTurn/)
  })
})