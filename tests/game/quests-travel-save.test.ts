import { describe, expect, it } from "vitest"
import { renderToStaticMarkup } from "react-dom/server"
import React from "react"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { resolveActiveExploreScene } from "@/lib/game/explore/sync-board-scene"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { confirmMapArrivalInMemory } from "@/lib/game/explore/travel-resolve"
import { neighbors } from "@/lib/game/explore/travel-graph"
import { commitHarborDoorArrivalInMemory } from "@/lib/game/explore/travel-resolve"
import { buildChapterRecap } from "@/lib/game/chapter-recap"
import { buildQuestJournalView } from "@/lib/game/adventure-journal"
import { readQuestProgress, readTrackedQuestId, setTrackedQuestId } from "@/lib/game/quests/progress"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { QuestPath } from "@/components/game/quest-path"
import { buildReaderJournal } from "@/lib/game/adventure-journal"
import {
  aliasLocationId,
  canonicalLocationId,
  toCanonical,
  toLegacy,
  sameLocationId,
  lookupByLocationId,
} from "@/lib/game/location-id"
import { locationById, resolveLocationId } from "@/lib/game/locations"
import { regionIdForGameLocation } from "@/lib/world/regions/location-bridge"
import { loadAuthoredLocations } from "@/lib/content/authored"
import type { LocationId } from "@/lib/game/locations"
import type { ExploreScene } from "@/lib/game/explore/schema"

function canonDocksSave() {
  const memory = hydrateCanonFields(
    createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }),
  )
  memory.scene = { ...memory.scene, where: "Harbor Docks" }
  memory.world = { ...memory.world, currentLocationId: "loc_harbor_docks" }
  return memory
}

function reload(memory: unknown) {
  return parseStoryMemory(JSON.parse(JSON.stringify(memory)))
}

describe("P0-1 door arrival commits the board", () => {
  it("persists tavern arrival across hydrate and reload", () => {
    const save = canonDocksSave()
    const arrived = commitHarborDoorArrivalInMemory(
      save as unknown as Record<string, unknown>,
      "The Lantern & Lark",
    )
    const hydrated = hydrateCanonFields(reload(arrived)!)
    expect(hydrated.world?.currentLocationId).toBe("loc_lantern_lark")
    expect(resolveExploreBoardLocationId(hydrated, "The Lantern & Lark")).toBe("loc_lantern_lark")
    expect(hydrated.scene.where).toMatch(/Lantern/)
    const recap = buildChapterRecap({
      memory: hydrated,
      players: [{ id: "p1", character_name: "Mira", location: "The Lantern & Lark" }],
      events: [],
      focusPlayerId: "p1",
    })
    expect(recap.where.toLowerCase()).toContain("lantern")
    expect(recap.where.toLowerCase()).not.toContain("docks")
  })

  it("falls back to scene.where then player location when the world id is missing", () => {
    expect(
      resolveExploreBoardLocationId(
        { world: {}, scene: { where: "The Lantern & Lark" } },
        "Harbor Docks",
      ),
    ).toBe("loc_lantern_lark")
    expect(
      resolveExploreBoardLocationId(
        { world: { currentLocationId: "" }, scene: { where: "The Lantern & Lark" } },
        "Harbor Docks",
      ),
    ).toBe("loc_lantern_lark")
    expect(resolveExploreBoardLocationId({ scene: {} }, "The Lantern & Lark")).toBe(
      "loc_lantern_lark",
    )
  })
})

describe("P0-2 location id aliases", () => {
  it("treats hyphenated ids as canonical and underscores as aliases", () => {
    expect(canonicalLocationId("loc_lantern_lark")).toBe("loc-lantern-lark")
    expect(canonicalLocationId("loc-lantern-lark")).toBe("loc-lantern-lark")
    expect(aliasLocationId("loc-lantern-lark")).toBe("loc_lantern_lark")
    expect(aliasLocationId("loc_harbor_docks")).toBe("loc_harbor_docks")
    expect(toCanonical("loc_lantern_lark")).toBe("loc-lantern-lark")
    expect(toLegacy("loc-lantern-lark")).toBe("loc_lantern_lark")
    expect(sameLocationId("loc-lantern-lark", "loc_lantern_lark")).toBe(true)
  })

  it("resolves either id spelling through the location catalog", () => {
    expect(resolveLocationId("loc-lantern-lark")).toBe("loc_lantern_lark")
    expect(resolveLocationId("loc_lantern_lark")).toBe("loc_lantern_lark")
    expect(locationById(toLegacy("loc-harbor-docks") as "loc_harbor_docks").name).toMatch(/Harbor Docks/)
  })

  it("looks up a real pack scene from a hyphenated exit id", () => {
    const pack = serializeExploreScenesPack()
    const docks = lookupByLocationId(pack, "loc-harbor-docks")
    const tavern = lookupByLocationId(pack, "loc-lantern-lark")
    expect(docks?.locationId).toBe("loc-harbor-docks")
    expect(tavern?.locationId).toBe("loc-lantern-lark")
    const exit = docks!.exits.find((row) => row.to === "loc-lantern-lark")
    expect(exit).toBeDefined()
    const next = resolveActiveExploreScene(
      docks as ExploreScene,
      { world: { currentLocationId: "loc_harbor_docks" } },
      pack,
      exit!.to as LocationId,
    )
    expect(next.locationId).toBe("loc-lantern-lark")
    expect(lookupByLocationId(pack, "loc_lantern_lark")?.locationId).toBe("loc-lantern-lark")
  })
})

describe("P1-3 journal quests fallback and authored grants", () => {
  it("builds journal cards from memory.quests when questProgress is empty", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    expect(readQuestProgress(memory)).toEqual([])
    expect(memory.quests.length).toBeGreaterThan(0)
    const view = buildQuestJournalView(memory)
    const titles = [...view.main, ...view.world, ...view.completed].map((card) => card.title)
    expect(titles).toContain(memory.quests[0]!.title)
  })

  it("settles authored campaign-start progress onto the existing save JSON", () => {
    const memory = canonDocksSave()
    const settled = settleAuthoredTurnOnSave(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: [],
      storyItemIds: [],
      flags: [],
      questTags: [],
      rumourTags: [],
      beatTags: [],
    })
    expect(readQuestProgress(settled.memory).length).toBeGreaterThan(0)
    const reloaded = reload(settled.memory)!
    expect(readQuestProgress(reloaded).length).toBeGreaterThan(0)
    expect(buildQuestJournalView(reloaded).main.length).toBeGreaterThan(0)
  })
})

describe("P1-4 tracked quest pin survives reload", () => {
  it("keeps trackedQuestId on story_memory JSON and uses it as the QuestPath pin", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.activeQuestId = "rivervale_lantern_debt"
    const pinned = setTrackedQuestId(memory, "rivervale_cellar_letters")
    const reloaded = reload(pinned)!
    expect(readTrackedQuestId(reloaded)).toBe("rivervale_cellar_letters")
    expect(buildQuestJournalView(reloaded).trackedQuestId).toBe("rivervale_cellar_letters")
    const html = renderToStaticMarkup(
      React.createElement(QuestPath, {
        memory: reloaded,
        quests: buildReaderJournal(reloaded).quests,
      }),
    )
    expect(html).toContain("Cellar Letter Run")
    const firstSummary = html.split("<summary>")[1] ?? ""
    expect(firstSummary).toContain("Cellar Letter Run")
    expect(firstSummary).not.toContain("Lantern Bridge Debt")
  })
})

describe("P1-5 Harbor Docks and Lantern Bridge are two-way", () => {
  it("adds the authored reverse edge and maps Rivervale ids", () => {
    const docks = loadAuthoredLocations().find((row) => row.id === "loc-harbor-docks")
    expect(docks?.connection_ids).toContain("loc-lantern-bridge")
    const connections = (docks as { connections?: { to: string }[] } | undefined)?.connections
    expect(connections?.some((edge) => edge.to === "loc-lantern-bridge")).toBe(true)

    const fromDocks = neighbors("loc_harbor_docks", {}).map((edge) => edge.to)
    expect(fromDocks).toContain("loc_lantern_bridge")
    const fromBridge = neighbors("loc_lantern_bridge" as LocationId, {}).map((edge) => edge.to)
    expect(fromBridge).toContain("loc_harbor_docks")

    expect(resolveLocationId("loc-lantern-bridge")).toBe("loc_lantern_bridge")
    expect(resolveLocationId("loc_lantern_bridge")).toBe("loc_lantern_bridge")
    expect(resolveLocationId("The Lantern Bridge")).toBe("loc_lantern_bridge")
    expect(regionIdForGameLocation("loc-lantern-bridge")).toBe("rivervale")
    expect(regionIdForGameLocation("loc_lantern_bridge")).toBe("rivervale")
    expect(regionIdForGameLocation("loc-rivervale-quays")).toBe("rivervale")

    const arrived = confirmMapArrivalInMemory(
      { world: { currentLocationId: "loc_harbor_docks" }, scene: { where: "Harbor Docks" }, questFlags: ["chapter_2_complete"] },
      "loc_lantern_bridge" as LocationId,
    )
    expect(arrived.world).toMatchObject({ currentLocationId: "loc_lantern_bridge" })
    expect(String(arrived.scene && (arrived.scene as { where?: string }).where)).toMatch(/Lantern Bridge/)
  })
})
