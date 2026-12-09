import { writeFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it, afterAll } from "vitest"
import { ART_MANIFEST, ART_MANIFEST_KEYS, MAX_ART_ASSETS } from "@/lib/art/manifest"
import { parseArtAssetKey } from "@/lib/art/keys"

afterAll(() => {
  if (process.env.UPDATE_ART_KEYS === "1") {
    writeFileSync(
      join(process.cwd(), "lib/art/manifest-keys.json"),
      `${JSON.stringify(ART_MANIFEST_KEYS, null, 2)}\n`,
    )
  }
})

describe("art manifest", () => {
  it("stays within the $10 / ~330 asset cap", () => {
    expect(ART_MANIFEST_KEYS.length).toBeGreaterThan(200)
    expect(ART_MANIFEST_KEYS.length).toBeLessThanOrEqual(MAX_ART_ASSETS)
  })

  it("has a prompt for every key", () => {
    for (const key of ART_MANIFEST_KEYS) {
      expect(ART_MANIFEST[key]?.length).toBeGreaterThan(40)
      expect(parseArtAssetKey(key)).toBe(key)
    }
  })

  it("includes major character portrait and mood shots", () => {
    expect(ART_MANIFEST["char.kael_rivervale.portrait"]).toBeDefined()
    expect(ART_MANIFEST["char.kael_rivervale.mood"]).toBeDefined()
    expect(ART_MANIFEST["char.kael_rivervale.scene"]).toBeDefined()
  })
})