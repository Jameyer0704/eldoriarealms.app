import { describe, expect, it } from "vitest"
import {
  encodeBillingEntitlementsOnConditions,
  parseBillingEntitlementsFromConditions,
} from "@/lib/billing/cosmetics"

describe("keepsakes entitlements", () => {
  it("round-trips owned cosmetic packs on player conditions", () => {
    const conditions = encodeBillingEntitlementsOnConditions(undefined, {
      ownedCosmetics: ["portrait_styles", "journal_themes"],
    })
    const parsed = parseBillingEntitlementsFromConditions(conditions)
    expect(parsed.ownedCosmetics).toEqual(["portrait_styles", "journal_themes"])
  })
})