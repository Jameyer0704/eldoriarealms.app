import { describe, expect, it } from "vitest"
import { formatWorldBibleForPrompt, regionIdForLocation } from "@/lib/world/eldoria-bible"
import { lorePageBySlug, lorePages } from "@/lib/world/lore-pages"

describe("lore pages", () => {
  it("has one page per region, faction, companion, and the mystery, with unique slugs", () => {
    const pages = lorePages()
    const slugs = pages.map((p) => p.slug)
    expect(new Set(slugs).size).toBe(slugs.length)
    expect(pages.filter((p) => p.kind === "region")).toHaveLength(7)
    expect(pages.filter((p) => p.kind === "faction")).toHaveLength(5)
    expect(pages.filter((p) => p.kind === "companion")).toHaveLength(10)
    expect(lorePageBySlug("hollow-crown")?.kind).toBe("mystery")
    expect(lorePageBySlug("missing")).toBeUndefined()
  })

  it("never publishes a companion secret", () => {
    const kael = lorePageBySlug("kael_rivervale")
    expect(kael).toBeDefined()
    const text = [kael!.summary, ...kael!.body].join(" ")
    expect(text).not.toMatch(/letters for the Veiled Circle/i)
    expect(text).toMatch(/Kael Thornmantle/)
    const lyra = lorePageBySlug("lyra_silvergale")
    expect([lyra!.summary, ...lyra!.body].join(" ")).not.toMatch(/erased records/i)
    expect(text).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("maps known locations onto the short bible", () => {
    expect(regionIdForLocation("Frosthold gates")).toBe("frosthold")
    expect(regionIdForLocation("The Ashbound Marches")).toBe("ashbound_marches")
    expect(regionIdForLocation("Rivervale")).toBe("rivervale")
    expect(regionIdForLocation("somewhere new")).toBeUndefined()
    const focused = formatWorldBibleForPrompt("Frosthold")
    expect(focused).toContain("The Iron Gate")
    expect(focused).not.toMatch(/Silkwood|Factions:/)
    const unknown = formatWorldBibleForPrompt("somewhere new")
    expect(unknown).toContain("The Lantern Bridge")
  })

  it("links a region to its deep chronicle and leaves Silkwood thin", () => {
    const court = lorePageBySlug("llerivalen")
    expect(court?.related.some((link) => link.href === "/world/sunken-court")).toBe(true)
    const silk = lorePageBySlug("silkwood")
    expect(silk?.related.some((link) => link.href.startsWith("/world/") && link.href !== "/world")).toBe(
      false,
    )
  })
})