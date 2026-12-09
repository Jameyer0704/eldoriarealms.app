import { describe, expect, it } from "vitest"
import { parseArtAssetKey } from "@/lib/art/keys"

describe("parseArtAssetKey", () => {
  it("accepts global and namespaced keys", () => {
    expect(parseArtAssetKey("landing.hero")).toBe("landing.hero")
    expect(parseArtAssetKey("archetype.enchantress")).toBe("archetype.enchantress")
    expect(parseArtAssetKey("npc.kael_rivervale")).toBe("npc.kael_rivervale")
    expect(parseArtAssetKey("../evil")).toBeNull()
  })
})