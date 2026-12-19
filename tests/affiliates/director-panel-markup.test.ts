import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("director referral panel markup", () => {
  it("shows tracking copy and no payout execution controls", () => {
    const panel = read("components/admin/referral-panel.tsx")
    expect(panel).toMatch(/Referral tracking/)
    expect(panel).toMatch(/Payouts owed/)
    expect(panel).toMatch(/This page does not send money/)
    expect(panel).toMatch(/min-h-11/)
    expect(panel).toMatch(/overflow-x-hidden/)
    expect(panel).not.toMatch(/approve|mark_paid|stripe\.transfers|payouts\/request/)
    expect(panel).not.toMatch(/mature|nsfw|18\+|21\+/i)
  })
})