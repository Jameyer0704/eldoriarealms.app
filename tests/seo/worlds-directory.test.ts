import { describe, expect, it } from "vitest"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import { breadcrumbJsonLd, worldsBreadcrumbJsonLd, worldsCollectionJsonLd, worldsItemListJsonLd } from "@/lib/seo/json-ld"
import { filterWorldDirectory, worldDirectoryCards, worldDirectoryFilters } from "@/lib/seo/worlds-directory"

describe("worlds directory", () => {
  it("copies the realm catalog in file order and does not rewrite the summary", () => {
    const cards = worldDirectoryCards()
    expect(cards.map((card) => card.slug)).toEqual(WORLD_REALMS.map((realm) => realm.slug))
    for (const [index, card] of cards.entries()) {
      const realm = WORLD_REALMS[index]!
      expect(card.title).toBe(realm.title)
      expect(card.kicker).toBe(realm.kicker)
      expect(card.summary).toBe(realm.summary)
      expect(card.vibeId).toBe(realm.playSlug)
      expect(card.vibeLabel).toBe(realm.playLabel)
      expect(card.playLabel).toBe(realm.ctaLabel)
      expect(card.chronicleHref).toBe(`/world/${realm.slug}`)
      expect(card.playHref).toBe(`/?scenario=${realm.scenarioId}`)
      expect(card.summary).not.toBe(realm.history[0])
    }
  })

  it("builds All Realms plus one pill per vibe, in first-seen order", () => {
    const filters = worldDirectoryFilters()
    expect(filters[0]).toEqual({ id: "all", label: "All Realms" })
    expect(filters.slice(1).map((filter) => filter.id)).toEqual([
      "gothic-romance",
      "coop-rpg",
      "fantasy-romance",
      "solo-rpg",
      "cozy-fantasy",
      "dark-fantasy",
    ])
    expect(filters.slice(1).map((filter) => filter.label)).toEqual([
      "Gothic romance",
      "Co-op RPG online",
      "Fantasy romance",
      "Solo tabletop RPG",
      "Cozy fantasy",
      "Dark fantasy",
    ])
    const cards = worldDirectoryCards()
    expect(filterWorldDirectory(cards, "all")).toHaveLength(6)
    expect(filterWorldDirectory(cards, "nope")).toHaveLength(6)
    expect(filterWorldDirectory(cards, "cozy-fantasy").map((card) => card.slug)).toEqual(["briarwood-mystery"])
  })

  it("emits collection, item list, and breadcrumb JSON-LD", () => {
    const origin = "https://eldoria.app"
    const cards = worldDirectoryCards()
    const collection = worldsCollectionJsonLd({ origin, name: "Realms of Eldoria", description: "Read a chronicle or start a story." })
    expect(collection["@type"]).toBe("CollectionPage")
    expect(collection.url).toBe(`${origin}/worlds`)
    const list = worldsItemListJsonLd({ origin, cards })
    expect(list["@type"]).toBe("ItemList")
    expect(list.itemListElement).toHaveLength(6)
    expect(list.itemListElement[0]).toMatchObject({ position: 1, name: "The Sunken Court", url: `${origin}/world/sunken-court` })
    const crumb = worldsBreadcrumbJsonLd({ origin })
    expect(crumb.itemListElement.map((item) => item.name)).toEqual(["Eldoria", "Worlds"])
    expect(crumb.itemListElement[1]?.item).toBe(`${origin}/worlds`)
    const lore = breadcrumbJsonLd({ origin, slug: "llerivalen", title: "Llerivalen" })
    expect(lore.itemListElement[1]).toMatchObject({ name: "Worlds", item: `${origin}/worlds` })
    const realm = breadcrumbJsonLd({
      origin,
      slug: "sunken-court",
      title: "The Sunken Court",
      hub: { name: "Worlds", path: "/worlds" },
    })
    expect(realm.itemListElement[1]).toMatchObject({ name: "Worlds", item: `${origin}/worlds` })
    expect(realm.itemListElement[2]?.item).toBe(`${origin}/world/sunken-court`)
  })
})