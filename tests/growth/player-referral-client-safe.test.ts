import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("player referral client bundle", () => {
  it("keeps invite UI on client-safe math only", () => {
    const card = read("components/growth/invite-friend-card.tsx")
    expect(card).toMatch(/player-referral-math/)
    expect(card).not.toMatch(/player-referral-crypto|node:crypto/)
  })

  it("isolates node:crypto in the server crypto module", () => {
    expect(read("lib/growth/player-referral-math.ts")).not.toMatch(/node:crypto/)
    expect(read("lib/growth/player-referral-crypto.ts")).toMatch(/node:crypto/)
  })
})