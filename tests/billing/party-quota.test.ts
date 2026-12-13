import { describe, expect, it } from "vitest"
import { billableUserId, isAnonymousEmail } from "@/lib/billing/party-quota"

describe("party quota payer", () => {
  it("bills the owner when two or more people are seated", () => {
    expect(billableUserId({
      actorUserId: "guest",
      ownerUserId: "host",
      seatedPlayers: 2,
    })).toBe("host")
  })

  it("bills the actor on a solo seat even if an owner id exists", () => {
    expect(billableUserId({
      actorUserId: "solo",
      ownerUserId: "solo",
      seatedPlayers: 1,
    })).toBe("solo")
  })

  it("falls back to the actor when the owner id is missing", () => {
    expect(billableUserId({
      actorUserId: "solo",
      ownerUserId: null,
      seatedPlayers: 3,
    })).toBe("solo")
  })

  it("recognizes anonymous emails only", () => {
    expect(isAnonymousEmail("abc@anonymous.eldoria")).toBe(true)
    expect(isAnonymousEmail("a@eldoria.app")).toBe(false)
    expect(isAnonymousEmail(null)).toBe(false)
  })
})