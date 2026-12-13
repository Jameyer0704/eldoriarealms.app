import { describe, expect, it } from "vitest"
import { WORLD_REALMS, worldRealmBySlug } from "@/lib/seo/world-realms"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { getRelatedContentForPlay, getRelatedContentForWorld } from "@/lib/seo/related-links"

describe("related guides", () => {
  it("rotates the sunken court to the next realms and the next play guides", () => {
    const related = getRelatedContentForWorld("sunken-court")
    expect(related.worlds.map((link) => link.href)).toEqual([
      "/world/ironspire-heist",
      "/world/blackmere-castle",
      "/world/starfall-academy",
    ])
    expect(related.worlds[0]).toEqual({
      href: "/world/ironspire-heist",
      title: "Ironspire",
      blurb: worldRealmBySlug("ironspire-heist")!.summary,
    })
    expect(related.plays.map((link) => link.href)).toEqual([
      "/play/cozy-fantasy",
      "/play/dark-fantasy",
    ])
    expect(related.plays[0]?.title).toBe(playLandingBySlug("cozy-fantasy")!.heading)
    expect(related.plays[0]?.blurb).toBe(playLandingBySlug("cozy-fantasy")!.lede)
  })

  it("rotates a play page off itself and onto its realm first", () => {
    const related = getRelatedContentForPlay("gothic-romance")
    expect(related.plays.map((link) => link.href)).toEqual([
      "/play/cozy-fantasy",
      "/play/dark-fantasy",
    ])
    expect(related.worlds.map((link) => link.href)).toEqual([
      "/world/sunken-court",
      "/world/ironspire-heist",
      "/world/blackmere-castle",
    ])
    expect(related.worlds[0]?.title).toBe("The Sunken Court")
    expect(related.worlds[0]?.blurb).toBe(worldRealmBySlug("sunken-court")!.summary)
  })

  it("never links a page to itself and falls back for unknown slugs", () => {
    for (const realm of WORLD_REALMS) {
      const related = getRelatedContentForWorld(realm.slug)
      const hrefs = [...related.worlds, ...related.plays].map((link) => link.href)
      expect(hrefs).not.toContain(`/world/${realm.slug}`)
      expect(related.worlds).toHaveLength(3)
      expect(related.plays).toHaveLength(2)
    }
    for (const page of PLAY_LANDINGS) {
      const related = getRelatedContentForPlay(page.slug)
      const hrefs = [...related.worlds, ...related.plays].map((link) => link.href)
      expect(hrefs).not.toContain(`/play/${page.slug}`)
      expect(related.worlds).toHaveLength(3)
      expect(related.plays).toHaveLength(2)
    }
    expect(getRelatedContentForWorld("nope").worlds.map((link) => link.href)).toEqual([
      "/world/sunken-court",
      "/world/ironspire-heist",
      "/world/blackmere-castle",
    ])
    expect(getRelatedContentForPlay("  ").plays.map((link) => link.href)).toEqual([
      "/play/fantasy-romance",
      "/play/solo-rpg",
    ])
    expect(getRelatedContentForWorld(12 as unknown as string).plays).toHaveLength(2)
  })
})