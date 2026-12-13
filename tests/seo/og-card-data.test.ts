import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { lorePages } from "@/lib/world/lore-pages"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { getPlayOgCardData, getWorldOgCardData, OG_SUBTITLE_MAX, OG_TITLE_MAX } from "@/lib/seo/og-card-data"

const banned = /mature|adult|nsfw|18\+|21\+/i

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("og card data", () => {
  it("describes a realm without throwing", () => {
    const card = getWorldOgCardData("sunken-court")
    expect(card.title).toBe("The Sunken Court")
    expect(card.badge).toBe("Realm")
    expect(card.subtitle).toBe(
      "A tide-flooded palace in Llerivalen, where masked clerks keep a dripping ledger and the lamps gutter at every stair.",
    )
    expect(getWorldOgCardData("  ashen-frontier  ").title).toBe("The Ashen Frontier")
  })

  it("describes lore after realms, including the mystery", () => {
    expect(getWorldOgCardData("hollow-crown")).toMatchObject({
      title: "The Hollow Crown",
      badge: "Mystery",
    })
    expect(getWorldOgCardData("llerivalen").badge).toBe("Realm")
    expect(getWorldOgCardData("llerivalen").title).toBe("Llerivalen")
    expect(getWorldOgCardData("crown").badge).toBe("Faction")
    const companion = lorePages().find((page) => page.kind === "companion")
    expect(companion).toBeTruthy()
    expect(getWorldOgCardData(companion!.slug).badge).toBe("Companion")
    expect(getWorldOgCardData(companion!.slug).title).toBe(companion!.title)
  })

  it("falls back for an unknown world slug", () => {
    const fallback = {
      title: "Eldoria",
      subtitle: "A free fantasy story where you are the hero. Make a choice. Roll the dice.",
      badge: "Living realms",
    }
    expect(getWorldOgCardData("no-such-realm")).toEqual(fallback)
    expect(getWorldOgCardData("")).toEqual(fallback)
    expect(getWorldOgCardData("   ")).toEqual(fallback)
    expect(getWorldOgCardData(undefined as unknown as string)).toEqual(fallback)
  })

  it("uses the play heading and a fixed badge", () => {
    expect(getPlayOgCardData("fantasy-romance")).toMatchObject({
      title: "A fantasy romance you play",
      badge: "Fantasy romance",
    })
    expect(getPlayOgCardData("solo-rpg").badge).toBe("Solo RPG")
    expect(getPlayOgCardData("gothic-romance").badge).toBe("Gothic romance")
    expect(getPlayOgCardData("cozy-fantasy").badge).toBe("Cozy fantasy")
    expect(getPlayOgCardData("dark-fantasy").badge).toBe("Dark fantasy")
    expect(getPlayOgCardData("coop-rpg").badge).toBe("Co-op RPG")
    expect(getPlayOgCardData("gothic-romance").title).toBe("A gothic romance you can play tonight")
    expect(getPlayOgCardData("  cozy-fantasy  ").title).toBe("A cozy fantasy RPG by the fire")
  })

  it("falls back for an unknown play slug", () => {
    const fallback = {
      title: "Play Eldoria",
      subtitle: "A free fantasy story in your browser. Make a choice. Roll the dice.",
      badge: "Play free",
    }
    expect(getPlayOgCardData("nope")).toEqual(fallback)
    expect(getPlayOgCardData("")).toEqual(fallback)
  })

  it("clamps long lines and stays PG-13 for every public slug", () => {
    for (const realm of WORLD_REALMS) {
      const card = getWorldOgCardData(realm.slug)
      expect(card.title.length).toBeLessThanOrEqual(OG_TITLE_MAX)
      expect(card.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    for (const page of lorePages()) {
      const card = getWorldOgCardData(page.slug)
      expect(card.title.length).toBeGreaterThan(0)
      expect(card.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    for (const page of PLAY_LANDINGS) {
      const card = getPlayOgCardData(page.slug)
      expect(card.title).toBe(page.heading)
      expect(`${card.title}\n${card.subtitle}\n${card.badge}`).not.toMatch(banned)
    }
    const long = getWorldOgCardData("hollow-crown")
    expect(long.subtitle.endsWith("…")).toBe(true)
    expect(long.subtitle.length).toBeLessThanOrEqual(OG_SUBTITLE_MAX)
  })

  it("paints cards with ImageResponse and does not fetch", () => {
    for (const rel of ["app/world/[slug]/opengraph-image.tsx", "app/play/[slug]/opengraph-image.tsx"]) {
      const source = read(rel)
      expect(source).toMatch(/from "next\/og"/)
      expect(source).toMatch(/width: 1200/)
      expect(source).toMatch(/height: 630/)
      expect(source).toMatch(/image\/png/)
      expect(source).toMatch(/params: Promise<\{ slug: string \}>/)
      expect(source).toMatch(/await params/)
      expect(source).toMatch(/ELDORIA/)
      expect(source).toMatch(/linear-gradient\(160deg, #0d0d14/)
      expect(source).toMatch(/#e4c27a/)
      expect(source).toMatch(/#f4efe4/)
      expect(source).not.toMatch(/fetch\(|fonts:|https?:\/\//)
      expect(source).not.toMatch(banned)
      expect(source).not.toMatch(/generateImageMetadata|notFound\(/)
    }
    expect(read("app/world/[slug]/opengraph-image.tsx")).toMatch(/getWorldOgCardData/)
    expect(read("app/play/[slug]/opengraph-image.tsx")).toMatch(/getPlayOgCardData/)
    expect(read("app/world/[slug]/opengraph-image.tsx")).toMatch(/export const alt = "Eldoria world"/)
    expect(read("app/play/[slug]/opengraph-image.tsx")).toMatch(/export const alt = "Play an Eldoria story"/)
    const data = read("lib/seo/og-card-data.ts")
    expect(data).not.toMatch(/formatAppearance|lookVibe|character-meta/)
    expect(data).not.toMatch(banned)
  })
})