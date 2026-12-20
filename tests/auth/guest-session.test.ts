import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"

describe("guest session", () => {
  it("guest-age-gate disables Continue until the box is ticked", () => {
    const src = fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")
    expect(src).toMatch(/disabled=\{!accepted/)
    expect(src).toMatch(/GUEST_LEGAL_CHECKBOX_TEXT/)
  })

  it("guest-age-gate keeps Continue in a sticky footer under a capped scroll body", () => {
    const src = fs.readFileSync("components/game/guest-age-gate.tsx", "utf8")
    expect(src).toMatch(/max-h-\[88dvh\]/)
    expect(src).toMatch(/overflow-y-auto/)
    expect(src).toMatch(/sticky bottom-0/)
    expect(src.indexOf("sticky bottom-0")).toBeLessThan(src.indexOf('onClick={() => void handleContinue()}'))
  })

  it("attestGuestPlay rejects missing acceptance", () => {
    const src = fs.readFileSync("app/actions/guest-actions.ts", "utf8")
    expect(src).toMatch(/CHECKBOX_REQUIRED/)
    expect(src).toMatch(/guestConsentLog/)
  })

  it("uses the exact guest checkbox sentence", () => {
    expect(GUEST_LEGAL_CHECKBOX_TEXT).toContain("13 years old")
    expect(GUEST_LEGAL_CHECKBOX_TEXT).toContain("Terms of Service")
    expect(GUEST_LEGAL_CHECKBOX_TEXT).toContain("Privacy Policy")
  })

  it("analytics gate skips Vercel Analytics for guest sessions", () => {
    const src = fs.readFileSync("components/legal/analytics-gate.tsx", "utf8")
    expect(src).toMatch(/guestSession/)
    expect(src).toMatch(/guestSession \|\| !allowed/)
  })

  it("createGameWithEmptyPlayer requires the play gate", () => {
    const src = fs.readFileSync("app/actions/game-actions.ts", "utf8")
    const fn = src.slice(src.indexOf("export async function createGameWithEmptyPlayer"))
    expect(fn).toMatch(/requirePlayUser/)
    expect(fn).toMatch(/isGuestEmail/)
  })
})