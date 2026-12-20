import { describe, expect, it } from "vitest"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { filterHotspotsForView, questFlagsFromMemory } from "@/lib/game/explore/conditions"
import { buildMapTravelExploreRequest } from "@/lib/game/explore/map-travel-action"
import { validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { radialActionsForHotspot } from "@/lib/game/explore/radial-actions"
import { LOCATIONS } from "@/lib/game/locations"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"

const docks = requireExploreSceneByLocationId("loc-harbor-docks")

describe("playable Explore scenes", () => {
  it("mounts the same authored scenes validated by the server for every board location", () => {
    const scenes = serializeExploreScenesPack()
    for (const { id } of LOCATIONS) {
      expect(scenes[id]?.locationId).toBe(id.replaceAll("_", "-"))
    }
    // The older sidecar has a different set of NPCs and action ids.
    expect(scenes.loc_harbor_docks.hotspots.map((h) => h.id)).toContain("hs-npc-corwin-tamsell")
  })

  it("does not expose the hidden vault before a matching unlock", () => {
    const ids = (flags: string[]) =>
      filterHotspotsForView(docks, {
        time: "dusk",
        allowMature: false,
        questFlags: questFlagsFromMemory({ questFlags: flags }),
        inventoryItemIds: new Set(),
        bondStages: {},
      }).map((h) => h.id)
    expect(ids([])).not.toContain("hs-exit-harbor-vaults")
    expect(ids(["archive_key"])).toContain("hs-exit-harbor-vaults")
  })

  it("keeps every authored action in a full radial menu", () => {
    const verbs = [
      "talk",
      "inspect",
      "flirt",
      "attack",
      "steal",
      "give_gift",
      "cast",
      "use_item",
    ] as const
    expect(radialActionsForHotspot([...verbs])).toEqual(verbs)
  })

  it("checks one-time targets against the saved scene even if the board still has an older snapshot", () => {
    const chest = {
      ...docks.hotspots[0]!,
      type: "container" as const,
      once: true,
      standAt: docks.spawns.default,
      visibleWhen: undefined,
      lockedWhen: undefined,
      actions: ["open" as const],
    }
    const scene = { ...docks, hotspots: [chest] }
    for (const source of ["radial", "typed"] as const) {
      const result = validateExplorePlayerAction(
        {
          locationId: scene.locationId,
          action: {
            id: "open",
            clientTurn: 1,
            sessionId: "s",
            source,
            verb: "open",
            target: { id: chest.id, kind: "object" },
          },
          exploreState: { takenLoot: [] },
        },
        scene,
        { explore: { takenLoot: [chest.id] } },
      )
      expect(result).toMatchObject({ ok: false, reason: "There is nothing left to take." })
    }
  })

  it("uses the same quest unlocks for the map and for scene doors", () => {
    const memory = { questFlags: ["grove_found"] }
    const state = readExploreTravelWorldState(memory, "loc_moon_garden")
    expect(
      resolveTravel(
        {
          from: "loc_moon_garden",
          to: "loc_moonpetal_grove",
          mode: "walk",
        },
        state,
        memory,
      ).ok,
    ).toBe(true)
  })

  it("checks time, quest steps and bonds from the saved session, never a claimed time", () => {
    const request = {
      action: {
        id: "a",
        sessionId: "s",
        source: "typed" as const,
        clientTurn: 0,
        verb: "talk" as const,
        target: { kind: "npc" as const, id: "hs-npc-ysra-venn" },
      },
      locationId: "loc-moonpetal-grove",
      conditionContext: { time: "night" },
    }
    const grove = requireExploreSceneByLocationId(request.locationId)
    const night = { clock: { time: "night", day: 1 } }
    const friend = { npcs: [{ id: "ysra_venn", stage: "friend" }] }
    expect(validateExplorePlayerAction(request, grove, friend).ok).toBe(false)
    expect(
      validateExplorePlayerAction(request, grove, {
        ...night,
        npcs: [{ id: "ysra_venn", stage: "stranger" }],
      }).ok,
    ).toBe(false)
    expect(validateExplorePlayerAction(request, grove, { ...night, ...friend }).ok).toBe(true)

    const door = {
      ...request,
      locationId: docks.locationId,
      action: {
        ...request.action,
        verb: "go_through" as const,
        target: { kind: "door" as const, id: "hs-exit-nerissa-reef-shrine" },
      },
    }
    expect(validateExplorePlayerAction(door, docks, {}).ok).toBe(false)
    expect(
      validateExplorePlayerAction(door, docks, {
        questProgress: [
          {
            questId: "q-harbor-nerissa-salt-gold",
            currentStepIds: ["outwit-crown-divers"],
            status: "active",
          },
        ],
      }).ok,
    ).toBe(true)
  })
})

describe("map requests on the board", () => {
  const travel = (mode: "walk" | "fast") =>
    buildMapTravelExploreRequest({
      sessionId: "test",
      fromLocationId: "loc_harbor_docks",
      toLocationId: "loc_moon_garden",
      fromScene: docks,
      mode,
      clientTurn: 0,
      position: docks.spawns.default,
    }).request

  it("can load the scene referenced by a walking request and validate its graph edge", () => {
    const request = travel("walk")
    expect(request.locationId).toBe("loc-harbor-docks")
    expect(request.exploreState).toEqual({ pos: { "loc-harbor-docks": docks.spawns.default } })
    expect(
      validateExplorePlayerAction(request, requireExploreSceneByLocationId(request.locationId)).ok,
    ).toBe(true)
  })

  it("uses the travel log's exact, saved place names for visits but never mere mentions", () => {
    const from = "loc_tide_observatory"
    const state = readExploreTravelWorldState(
      {
        places: ["Lantern Quay", "The Lantern & Lark", "Near Moon Garden", "The Moon Garden road"],
        facts: ["A letter mentions Salt Archive."],
      },
      from,
    )
    expect(state.placeVisits.get("loc_harbor_docks")?.visits).toBe(1)
    expect(state.placeVisits.get("loc_lantern_lark")?.visits).toBe(1)
    expect(state.discoveredLocationIds.has("loc_moon_garden")).toBe(false)
    expect(state.discoveredLocationIds.has("loc_salt_archive")).toBe(false)
    expect(resolveTravel({ from, to: "loc_harbor_docks", mode: "fast" }, state, {}).ok).toBe(true)
  })

  it("validates fast travel against saved visits and discovery for clicks and commands", () => {
    const visited = {
      world: { discoveredLocationIds: ["loc_moon_garden"] },
      placeVisits: { loc_moon_garden: { visits: 1 } },
    }
    for (const source of ["map", "typed"] as const) {
      const request = travel("fast")
      request.action.source = source
      expect(validateExplorePlayerAction(request, docks, {}).ok).toBe(false)
      expect(validateExplorePlayerAction(request, docks, visited).ok).toBe(true)
    }
  })
})
