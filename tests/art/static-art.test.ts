import { existsSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"
import { ART_MANIFEST_KEYS } from "@/lib/art/manifest"
import {
  LIBRARY_ART_PLACEHOLDER_PATH,
  readStaticArtForKey,
  staticArtPathForKey,
} from "@/lib/art/static-art"

function publicDisk(webPath: string): string {
  return join(process.cwd(), "public", webPath.replace(/^\//, ""))
}

describe("static library art", () => {
  it("maps a known portrait key to the existing painted plate", () => {
    expect(staticArtPathForKey("char.kael_rivervale.portrait")).toBe(
      "/images/eldoria/portraits/portrait-kael-thornmantle-neutral.webp",
    )
  })

  it("falls back to the existing placeholder when a key has no dedicated plate", () => {
    expect(staticArtPathForKey("moment.opening_inn")).toBe(LIBRARY_ART_PLACEHOLDER_PATH)
    expect(existsSync(publicDisk(LIBRARY_ART_PLACEHOLDER_PATH))).toBe(true)
  })

  it("resolves every manifest key to a committed public file", () => {
    for (const key of ART_MANIFEST_KEYS) {
      const path = staticArtPathForKey(key)
      expect(existsSync(publicDisk(path)), `${key} -> ${path}`).toBe(true)
    }
  })

  it("reads placeholder bytes without generating", async () => {
    const art = await readStaticArtForKey("moment.opening_inn")
    expect(art?.path).toBe(LIBRARY_ART_PLACEHOLDER_PATH)
    expect(art?.bytes.byteLength).toBeGreaterThan(0)
    expect(art?.contentType).toBe("image/webp")
  })
})
