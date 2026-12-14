import { describe, it, expect } from "vitest"
import {
  encodeBillingEntitlementsOnConditions,
  mergeOwnedCosmetics,
  parseBillingEntitlementsFromConditions,
} from "@/lib/billing/cosmetics"

describe("billing entitlements on player conditions", () => {
  it("round-trips owned cosmetics without disturbing game conditions", () => {
    const base = ["Blessed", "__char_meta:{}"]
    const encoded = encodeBillingEntitlementsOnConditions(base, {
      ownedCosmetics: ["portrait_styles"],
    })
    expect(encoded[0]).toBe("Blessed")
    const parsed = parseBillingEntitlementsFromConditions(encoded)
    expect(parsed.ownedCosmetics).toEqual(["portrait_styles"])
  })

  it("merges duplicate grants idempotently", () => {
    expect(
      mergeOwnedCosmetics(["portrait_styles"], ["portrait_styles", "journal_themes"]),
    ).toEqual(["portrait_styles", "journal_themes"])
  })
})