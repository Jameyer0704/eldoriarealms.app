import { existsSync } from "node:fs"
import { describe, expect, it } from "vitest"
import { cartoonLocationPlateUrl, defaultCartoonLayers } from "@/components/scene/scene-plates"
import { eldoriaLocationPlatePath, locationSlugForId } from "@/lib/art/eldoria-plates"
import { loadAuthoredLocations } from "@/lib/content/authored"
import { loadEmbeddedExploreScenes } from "@/lib/game/explore/load-scenes"
import { buildRegionMapModel, shortestTravelPath } from "@/lib/game/explore/travel-graph"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import { locationById, LOCATIONS, resolveLocationId } from "@/lib/game/locations"
import { parseDMResponse } from "@/lib/game/response-parser"
import { buildDiscoveredLocations, travelPrefill } from "@/lib/game/world-map-log"
import { resolveMapArrival, travelGuidance } from "@/lib/game/world-view"

const records = loadAuthoredLocations().filter((row) => row.region === "harbor-estuary")
const { byLocationId } = loadEmbeddedExploreScenes(records)

describe("Harbor map travel requests", () => {
  it.each([
    ["Salt Market", "Market"],
    ["Maren Manor", "Manor"],
    ["Moonpetal Grove", "Grove"],
    ["Salt Archive", "Archive"],
  ])("guides typed and tapped trips to %s and recovers a confirmed arrival", (name, label) => {
    const draft = travelPrefill(name)
    const guide = travelGuidance(draft)
    expect(guide).toContain(`[LOCATION: ${name}]`)
    expect(guide).toBe(travelGuidance("I go to the " + label + "."))
    expect(guide).toBe(travelGuidance("I go to " + name))
    expect(parseDMResponse(guide).newLocation).toBe(name)
    expect(resolveMapArrival(draft, `You arrive at the ${name}.`, undefined, false)).toBe(name)
    expect(resolveMapArrival(draft, `You reach ${name}.`, undefined, true)).toBeUndefined()
    expect(
      resolveMapArrival(draft, `If you reach ${name}, ring the bell.`, undefined, false),
    ).toBeUndefined()
    expect(
      resolveMapArrival(draft, `You see ${name} ahead of you.`, undefined, false),
    ).toBeUndefined()
    expect(resolveMapArrival(draft, "", "Lantern Quay", false)).toBe("Lantern Quay")
  })
  it.each([
    "I never go to Salt Market.",
    "I go to the market?",
    "I ask about Maren Manor.",
    "I go to the road to Moonpetal Grove.",
    "I visit the market when the tide turns.",
    "I go to Salt Market. [LOCATION: Maren Manor]",
    "I set out for loc_salt_market_annex.",
  ])("does not turn a mention or an ambiguous command into travel (%s)", (action) => {
    expect(travelGuidance(action)).toBe("")
    expect(resolveMapArrival(action, "You reach Salt Market.", undefined, false)).toBeUndefined()
  })
  it("formats saved IDs as player-facing place names without rewriting custom drafts", () => {
    expect(travelPrefill("loc_salt_market")).toBe("I set out for Salt Market.")
    expect(travelPrefill("loc-harbor-docks")).toBe("I set out for Harbor Docks.")
    expect(travelPrefill("North of Salt Market")).toBe("I set out for North of Salt Market.")
    expect(travelPrefill("loc_unknown")).toBe("I set out for loc_unknown.")
    expect(
      buildDiscoveredLocations({
        memory: { places: ["loc_salt_market", "Salt Market"], scene: { where: "loc_salt_market" } },
      }),
    ).toMatchObject([{ name: "Salt Market", visits: 2, current: true }])
  })
})

describe("Harbor saved locations", () => {
  it.each(records)("matches the board ID and original assets for $name", (record) => {
    const id = record.id.replaceAll("-", "_")
    expect(resolveLocationId(record.name)).toBe(id)
    expect(resolveLocationId(id)).toBe(id)
    expect(resolveLocationId(record.id)).toBe(id)
    const loc = LOCATIONS.find((loc) => loc.id === id)!
    expect(loc?.name).toBe(record.name)
    expect(locationById(loc.id).rooms.length).toBeGreaterThan(0)
    expect(byLocationId.get(record.id)?.locationId).toBe(record.id)
    const tag = `[LOCATION: ${loc.stop ?? record.name}]`
    for (const input of [id, record.id, record.name]) {
      expect(travelPrefill(input)).toBe(`I set out for ${record.name}.`)
      if (record.hidden) {
        // A typed destination alone carries no proof that the door was unlocked.
        expect(travelGuidance(travelPrefill(input))).not.toContain(tag)
        expect(
          resolveMapArrival(travelPrefill(input), `You enter ${record.name}.`, undefined, false),
        ).toBeUndefined()
      } else {
        expect(travelGuidance(travelPrefill(input))).toContain(tag)
        expect(travelGuidance("I go to " + input)).toContain(tag)
      }
      expect(resolveLocationId(parseDMResponse(tag).newLocation)).toBe(id)
    }
    for (const time of ["day", "dusk", "night"] as const) {
      const plate = eldoriaLocationPlatePath(id, time)
      expect(existsSync("public" + plate), plate).toBe(true)
      for (const mobile of [true, false]) {
        const slug = locationSlugForId(id)
        const layers = defaultCartoonLayers(slug, time, mobile)
        expect(layers.bg).toBe(cartoonLocationPlateUrl(slug, time, mobile))
        for (const file of Object.values(layers)) {
          if (!file) continue
          expect(file.endsWith("-mobile.webp"), file).toBe(mobile)
          expect(existsSync("public" + file), file).toBe(true)
        }
      }
    }
  })

  it("maps the name on each Harbor door to the correct destination", () => {
    for (const scene of byLocationId.values()) {
      for (const exit of scene.exits) {
        if (!byLocationId.has(exit.to)) continue
        const label = scene.hotspots.find((h) => h.id === exit.hotspotId)!.label
        const id = resolveLocationId(label)
        expect(id, label).toBe(exit.to.replaceAll("-", "_"))
        if (!locationById(id!).hidden) {
          const guide = travelGuidance(travelPrefill(label))
          expect(resolveLocationId(parseDMResponse(guide).newLocation), label).toBe(id)
        }
      }
    }
  })
})

describe("hidden Harbor exits", () => {
  const docks = "loc_harbor_docks"
  const vaults = "loc_harbor_vaults"
  const reef = "loc_nerissa_reef_shrine"
  const cove = "loc_ysras_cove"
  const map = (memory: Record<string, unknown>) =>
    buildRegionMapModel("harbor_estuary", readExploreTravelWorldState(memory, docks), memory)
  it("does not reveal the Grove from an open return path to a discovered garden", () => {
    const garden = "loc_moon_garden"
    const grove = "loc_moonpetal_grove"
    const model = (questFlags: string[]) =>
      buildRegionMapModel("harbor_estuary", readExploreTravelWorldState({}, garden), { questFlags })
    expect(model([]).nodes.find((n) => n.id === grove)).toBeUndefined()
    expect(model([]).edges.some((e) => e.from === grove || e.to === grove)).toBe(false)
    expect(model(["grove_found"]).nodes.find((n) => n.id === grove)?.state).toBe("rumored")
    expect(model(["manor_garden_door"]).edges.some((e) => e.to === grove)).toBe(true)
  })
  it("keeps gated rooms and reverse edges off the map until revealed", () => {
    const hidden = [vaults, reef, cove]
    const { nodes, edges } = map({})
    for (const target of hidden) {
      expect(nodes.some((n) => n.id === target)).toBe(false)
      expect(edges.some((e) => e.from === target || e.to === target)).toBe(false)
    }
  })
  it.each([
    [vaults, { questFlags: ["archive_key"] }],
    [vaults, { questFlags: { archive_key: true } }],
    [vaults, { heldItemIds: ["archive-key"] }],
    [
      vaults,
      {
        questProgress: [
          {
            questId: "q-harbor-names-that-fade",
            status: "active",
            currentStepIds: ["vane-ambush"],
          },
        ],
      },
    ],
    [
      reef,
      {
        questProgress: [
          {
            questId: "q-harbor-nerissa-salt-gold",
            status: "active",
            currentStepIds: ["outwit-crown-divers"],
          },
        ],
      },
    ],
    [cove, { questFlags: ["ysra_cove_unlocked"] }],
  ] as const)("connects only the revealed door (%s, %j)", (to, memory) => {
    const { nodes, edges } = map(memory)
    expect(nodes.some((n) => n.id === to)).toBe(true)
    expect(
      edges.filter((e) => e.from === docks && [vaults, reef, cove].includes(e.to)).map((e) => e.to),
    ).toEqual([to])
    expect(shortestTravelPath(docks, to, memory)?.path).toEqual([docks, to])
    expect(shortestTravelPath(to, docks, null)?.path).toEqual([to, docks])
    const result = resolveTravel(
      { from: docks, to, mode: "walk" },
      readExploreTravelWorldState(memory, docks),
      memory,
    )
    expect(result).toMatchObject({ ok: true, to, storyTurns: 1 })
  })
  it("prevents a past visit or a completed quest bypassing a locked Vault door", () => {
    const memory = {
      world: { discoveredLocationIds: [vaults] },
      placeVisits: { [vaults]: { visits: 1 } },
      questProgress: [
        {
          questId: "q-harbor-names-that-fade",
          status: "complete",
          currentStepIds: ["vane-ambush"],
        },
      ],
    }
    for (const mode of ["walk", "fast"] as const) {
      expect(
        resolveTravel(
          { from: docks, to: vaults, mode },
          readExploreTravelWorldState(memory, docks),
          memory,
        ).ok,
      ).toBe(false)
    }
  })
})
