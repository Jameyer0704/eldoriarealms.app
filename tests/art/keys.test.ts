import { describe, expect, it } from "vitest"
import { parseArtAssetKey } from "@/lib/art/keys"

describe("parseArtAssetKey", () => {
  it("accepts global and namespaced keys", () => {
    expect(parseArtAssetKey("landing.hero")).toBe("landing.hero")
    expect(parseArtAssetKey("archetype.enchantress")).toBe("archetype.enchantress")
    expect(parseArtAssetKey("char.kael_rivervale.portrait")).toBe("char.kael_rivervale.portrait")
    expect(parseArtAssetKey("../evil")).toBeNull()
  })
})