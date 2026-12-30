import { beforeEach, describe, expect, it, vi } from "vitest"
import fs from "node:fs"

const sessionEverMature = vi.fn()
const ownerOrSessionMature = vi.fn()
const isGuestUserId = vi.fn()

vi.mock("@/components/share/session-ever-mature", () => ({
  sessionEverMature: (...args: unknown[]) => sessionEverMature(...args),
}))
vi.mock("@/components/share/share-eligibility", () => ({
  ownerOrSessionMature: (...args: unknown[]) => ownerOrSessionMature(...args),
}))
vi.mock("@/lib/billing/guest-turns", () => ({
  isGuestUserId: (...args: unknown[]) => isGuestUserId(...args),
}))

import { canShowSharePublishControl } from "@/components/share/share-publish-visibility"

const base = {
  sessionId: "36d18a92-8756-4742-bca5-b551ef85d56b",
  playUserId: "owner-1",
  ownerUserId: "owner-1",
  guest: false,
  contentMode: "standard",
}

describe("share publish control visibility", () => {
  beforeEach(() => {
    sessionEverMature.mockReset().mockResolvedValue(false)
    ownerOrSessionMature.mockReset().mockResolvedValue(false)
    isGuestUserId.mockReset().mockResolvedValue(false)
  })

  it("shows for the signed-in owner of a standard, never-mature session", async () => {
    expect(await canShowSharePublishControl(base)).toBe(true)
  })

  it("hides for guests, including guest owners", async () => {
    expect(await canShowSharePublishControl({ ...base, guest: true })).toBe(false)
    isGuestUserId.mockResolvedValue(true)
    expect(await canShowSharePublishControl(base)).toBe(false)
  })

  it("hides for signed-in non-owners", async () => {
    expect(await canShowSharePublishControl({ ...base, playUserId: "seat-2" })).toBe(false)
    expect(await canShowSharePublishControl({ ...base, ownerUserId: null })).toBe(false)
  })

  it("hides when the session is mature now or was ever mature", async () => {
    expect(await canShowSharePublishControl({ ...base, contentMode: "mature" })).toBe(false)
    sessionEverMature.mockResolvedValue(true)
    expect(await canShowSharePublishControl(base)).toBe(false)
  })

  it("hides when the owner has Mature Mode records", async () => {
    ownerOrSessionMature.mockResolvedValue(true)
    expect(await canShowSharePublishControl(base)).toBe(false)
  })

  it("fails closed on errors", async () => {
    sessionEverMature.mockRejectedValue(new Error("db"))
    expect(await canShowSharePublishControl(base)).toBe(false)
  })

  it("mounts the unchanged #204 ShareMomentButton only behind the visibility flag", () => {
    const panel = fs.readFileSync("components/hud/narration-panel.tsx", "utf8")
    expect(panel).toMatch(/canPublishShareMoment && sessionId && isNarration/)
    expect(panel).toMatch(/<ShareMomentButton sessionId=\{sessionId\} turnId=\{event\.id\} \/>/)
    const page = fs.readFileSync("app/game/[sessionId]/page.tsx", "utf8")
    expect(page).toMatch(/canShowSharePublishControl/)
  })
})
