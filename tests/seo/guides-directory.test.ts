import { describe, expect, it } from "vitest"
import { PLAY_LANDINGS } from "@/lib/seo/play-landings"
import {
  guidesBreadcrumbJsonLd,
  guidesCollectionJsonLd,
  guidesItemListJsonLd,
  serializeJsonLd,
} from "@/lib/seo/json-ld"
import {
  filterGuideDirectory,
  guideDirectoryCards,
  guideDirectoryFilters,
  guideThemeLabel,
} from "@/lib/seo/guides-directory"

describe("guides directory", () => {
  it("copies the play catalog in file order and does not rewrite the lede", () => {
    expect(guideThemeLabel("Fantasy Romance RPG — Eldoria")).toBe("Fantasy Romance")
    expect(guideThemeLabel("Co-op RPG Online — Eldoria")).toBe("Co-op RPG Online")
    const cards = guideDirectoryCards()
    expect(cards.map((card) => card.slug)).toEqual(PLAY_LANDINGS.map((page) => page.slug))
    for (const [index, card] of cards.entries()) {
      const page = PLAY_LANDINGS[index]!
      expect(card.title).toBe(page.heading)
      expect(card.summary).toBe(page.lede)
      expect(card.themeId).toBe(page.slug)
      expect(card.themeLabel).toBe(guideThemeLabel(page.title))
      expect(card.guideHref).toBe(page.path)
      expect(card.playHref).toBe(`/?scenario=${page.scenarioId}`)
      expect(card.playLabel).toBe(page.playLabel)
      expect(card.summary).not.toBe(page.points[0])
    }
  })

  it("builds All Guides plus one pill per landing, in file order", () => {
    const filters = guideDirectoryFilters()
    expect(filters[0]).toEqual({ id: "all", label: "All Guides" })
    expect(filters.slice(1).map((filter) => filter.id)).toEqual(PLAY_LANDINGS.map((page) => page.slug))
    expect(filters.slice(1).map((filter) => filter.label)).toEqual([
      "Fantasy Romance",
      "Solo Tabletop",
      "Gothic Romance",
      "Cozy Fantasy",
      "Dark Fantasy",
      "Co-op RPG Online",
    ])
    const cards = guideDirectoryCards()
    expect(filterGuideDirectory(cards, "all")).toHaveLength(6)
    expect(filterGuideDirectory(cards, "nope")).toHaveLength(6)
    expect(filterGuideDirectory(cards, "cozy-fantasy").map((card) => card.slug)).toEqual(["cozy-fantasy"])
  })

  it("emits collection, item list, and breadcrumb JSON-LD for /guides", () => {
    const origin = "https://eldoria.app"
    const cards = guideDirectoryCards()
    const collection = guidesCollectionJsonLd({
      origin,
      name: "Playstyle guides — Eldoria",
      description: "Choose a free Eldoria playstyle and start that story in the browser.",
    })
    expect(collection["@type"]).toBe("CollectionPage")
    expect(collection.url).toBe(`${origin}/guides`)
    const list = guidesItemListJsonLd({ origin, cards })
    expect(list["@type"]).toBe("ItemList")
    expect(list.itemListElement).toHaveLength(6)
    expect(list.itemListElement[0]).toMatchObject({
      position: 1,
      name: cards[0]?.title,
      url: `${origin}${cards[0]?.guideHref}`,
    })
    const crumb = guidesBreadcrumbJsonLd({ origin })
    expect(crumb.itemListElement.map((item) => item.name)).toEqual(["Eldoria", "Guides"])
    expect(crumb.itemListElement[1]?.item).toBe(`${origin}/guides`)
    const raw = serializeJsonLd(collection)
    expect(raw).not.toContain("</")
  })
})