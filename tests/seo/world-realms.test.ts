import { describe, expect, it } from "vitest"
import { lorePages } from "@/lib/world/lore-pages"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { PLAY_LANDINGS, playLandingBySlug } from "@/lib/seo/play-landings"
import { STARTER_SCENARIOS, starterScenarioById } from "@/lib/game/starter-scenarios"
import { WORLD_REALMS, worldRealmByRegionId, worldRealmBySlug, worldRealmPaths } from "@/lib/seo/world-realms"

const PAIRS = [
  ["sunken-court", "gothic-romance", "llerivalen", "sera_llerivalen"],
  ["ironspire-heist", "coop-rpg", "emberforge", "daren_ember"],
  ["blackmere-castle", "fantasy-romance", "frosthold", "theron_frosthold"],
  ["starfall-academy", "solo-rpg", "silvergale", "lyra_silvergale"],
  ["briarwood-mystery", "cozy-fantasy", "rivervale", "kael_rivervale"],
  ["ashen-frontier", "dark-fantasy", "ashbound_marches", "commander_ash"],
] as const

describe("world realms", () => {
  it("publishes six starter chronicles with disjoint slugs", () => {
    expect(WORLD_REALMS).toHaveLength(6)
    expect(WORLD_REALMS.map((realm) => realm.slug)).toEqual(PAIRS.map((row) => row[0]))
    const loreSlugs = new Set(lorePages().map((page) => page.slug))
    for (const realm of WORLD_REALMS) {
      expect(loreSlugs.has(realm.slug)).toBe(false)
      expect(realm.scenarioId).toBe(realm.slug)
      expect(realm.history.length).toBeGreaterThanOrEqual(2)
      expect(realm.landmarks).toHaveLength(3)
      expect(realm.factions.length).toBeGreaterThanOrEqual(1)
      expect(realm.summary.length).toBeGreaterThan(40)
      expect(realm.summary.length).toBeLessThanOrEqual(160)
      expect(realm.ctaLabel.startsWith("Begin Your Story in ")).toBe(true)
      expect(realm.regionHref).toBe(`/world/${realm.regionId}`)
    }
    expect(worldRealmBySlug("missing")).toBeUndefined()
    expect(worldRealmByRegionId("silkwood")).toBeUndefined()
    expect(worldRealmPaths()).toEqual(PAIRS.map((row) => `/world/${row[0]}`))
  })

  it("matches the live scenario, companion, and play landing", () => {
    for (const [slug, playSlug, regionId, companionId] of PAIRS) {
      const realm = worldRealmBySlug(slug)
      expect(realm?.playSlug).toBe(playSlug)
      expect(realm?.regionId).toBe(regionId)
      expect(worldRealmByRegionId(regionId)?.slug).toBe(slug)
      const scenario = starterScenarioById(slug)
      expect(scenario?.companionId).toBe(companionId)
      expect(realm?.companion.id).toBe(companionId)
      const npc = npcDefinitionById(companionId)
      expect(realm?.companion.name).toBe(npc?.name)
      expect(realm?.companion.role).toBe(npc?.role)
      expect(playLandingBySlug(playSlug)?.scenarioId).toBe(slug)
      expect(realm?.related.some((link) => link.href === `/play/${playSlug}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === `/world/${companionId}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === `/world/${regionId}`)).toBe(true)
      expect(realm?.related.some((link) => link.href === "/worlds")).toBe(true)
    }
    expect(PLAY_LANDINGS).toHaveLength(14)
    expect(STARTER_SCENARIOS).toHaveLength(6)
  })

  it("never publishes a spoiler secret or mature wording", () => {
    const blob = JSON.stringify(WORLD_REALMS)
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(blob).not.toMatch(/veiled_circle/i)
    for (const scenario of STARTER_SCENARIOS) {
      expect(blob).not.toContain(scenario.publicSecret)
      expect(blob).not.toContain(scenario.openingGuidance)
      const npc = npcDefinitionById(scenario.companionId)
      expect(npc).toBeDefined()
      expect(blob).not.toContain(npc!.secret)
    }
    const briar = worldRealmBySlug("briarwood-mystery")
    expect(briar?.factions.every((faction) => faction.href === undefined)).toBe(true)
    const court = worldRealmBySlug("sunken-court")
    expect(court?.factions.some((faction) => faction.href === "/world/crown")).toBe(true)
  })
})