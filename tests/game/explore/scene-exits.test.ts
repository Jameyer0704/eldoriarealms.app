import { describe, expect, it } from "vitest"
import { loadAuthoredLocations } from "@/lib/content/authored"
import {
  resolveExplorePlayerAction,
  clearExploreActionIdempotencyCache,
} from "@/lib/game/explore/action-resolve"
import { buildPlayerAction, exploreActionRequestSchema } from "@/lib/game/explore/action-validate"
import { conditionsForLocation } from "@/lib/game/explore/conditions"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import {
  loadAllExploreScenes,
  collectEmbeddedExploreValidationIssues,
} from "@/lib/game/explore/load-scenes"
import { findWalkPath } from "@/lib/game/explore/path"
import {
  exploreSceneSchema,
  isWalkableCell,
  normToWalkCell,
  validateExploreScene,
  type ExploreScene,
} from "@/lib/game/explore/schema"

const locations = loadAuthoredLocations()
const { byLocationId } = loadAllExploreScenes({ locations })

function cell(point: { x: number; y: number }) {
  return normToWalkCell(point.x, point.y)
}

describe("Explore exits in the authored location packs", () => {
  it("accepts the standalone Harbor pack and every embedded location under structural validation", () => {
    expect(loadAllExploreScenes().byLocationId.has("loc-harbor-docks")).toBe(true)
    expect(collectEmbeddedExploreValidationIssues(locations)).toEqual([])
  })

  it("checks actor feet, object centers and door approaches while allowing artwork over walls", () => {
    const base = byLocationId.get("loc-moon-garden")!
    const walkable = Array.from({ length: 18 }, (_, i) => (i < 9 ? "#" : ".").repeat(32))
    const standAt = { x: 0.5, y: 0.72 }
    const shape = { kind: "rect" as const, x: 0.3, y: 0.36, w: 0.08, h: 0.18 }
    const scene = {
      ...base,
      walkable,
      spawns: { default: standAt },
      exits: [],
      npcSpawns: [],
      combat: undefined,
      hotspots: [
        {
          ...base.hotspots[0]!,
          id: "wall",
          type: "door" as const,
          standAt,
          shape: { ...shape, y: 0.1 },
        },
        { ...base.hotspots[0]!, id: "actor", type: "enemy" as const, standAt, shape },
        {
          ...base.hotspots[0]!,
          id: "item",
          type: "object" as const,
          standAt,
          shape: { ...shape, y: 0.46 },
        },
      ],
    }
    expect(validateExploreScene(scene)).toEqual([])
    scene.hotspots[0]!.standAt = { x: 0.3, y: 0.1 }
    scene.hotspots[1]!.shape = { ...shape, y: 0.1 }
    scene.hotspots[2]!.shape = shape
    expect(validateExploreScene(scene)).toEqual(
      expect.arrayContaining([
        expect.stringMatching(/^blocked_standAt_wall/),
        expect.stringMatching(/^blocked_hotspot_actor/),
        expect.stringMatching(/^blocked_hotspot_item/),
        "hotspot_unreachable",
      ]),
    )
  })
  it("rejects a door whose stand can only be reached by cutting a blocked corner", () => {
    const base = byLocationId.get("loc-harbor-docks")!
    const walkable = Array.from({ length: 18 }, (_, row) =>
      Array.from({ length: 32 }, (_, col) =>
        row === col && (row === 1 || row === 2) ? "." : "#",
      ).join(""),
    )
    const start = { x: 1.5 / 32, y: 1.5 / 18 }
    const standAt = { x: 2.5 / 32, y: 2.5 / 18 }
    const door = base.hotspots.find((h) => h.type === "door")!
    const scene = {
      ...base,
      walkable,
      spawns: { default: start },
      npcSpawns: [],
      combat: undefined,
      exits: [],
      hotspots: [{ ...door, standAt }],
    }
    expect(validateExploreScene(scene)).toContain("hotspot_unreachable")
  })

  it("resolves exactly one travel effect per unlocked door across every pack", () => {
    try {
      for (const raw of [...byLocationId.values(), ...loadAllExploreScenes().scenes]) {
        const scene = sceneForRenderer(raw)
        for (const exit of scene.exits) {
          const hotspot = scene.hotspots.find((h) => h.id === exit.hotspotId)!
          const action = buildPlayerAction({
            sessionId: "test",
            source: "radial",
            verb: "go_through",
            clientTurn: 0,
            hotspot,
          })
          const memory = {
            questFlags: ["archive_key", exit.lockedUntil, exit.revealFlag].filter(Boolean),
            questProgress: [
              {
                questId: "q-harbor-nerissa-salt-gold",
                status: "active",
                currentStepIds: ["outwit-crown-divers"],
              },
            ],
          }
          const req = exploreActionRequestSchema.parse({
            locationId: scene.locationId,
            action,
            conditionContext: conditionsForLocation(scene, memory, false),
          })
          const result = resolveExplorePlayerAction(req, scene)
          expect(result.applied, exit.exitKey).toEqual([{ type: "travel", locationId: exit.to }])
          expect(byLocationId.has(exit.to), exit.exitKey).toBe(true)
          if (exit.lockedUntil || exit.unlock || exit.revealFlag) {
            const locked = resolveExplorePlayerAction(
              { ...req, action: { ...action, id: action.id + "-locked" }, conditionContext: {} },
              scene,
            )
            expect(locked.refused, exit.exitKey).toBeDefined()
            expect(locked.applied, exit.exitKey).toEqual([])
          }
        }
      }
    } finally {
      clearExploreActionIdempotencyCache()
    }
  })

  it("has a walkable entrance and a reachable door for every playable scene, with no dangling exits", () => {
    const errors: string[] = []
    for (const loc of locations) {
      if (loc.kind === "region") continue
      const scene = sceneForRenderer(byLocationId.get(loc.id)!)
      expect(scene.locationId).toBe(loc.id)
      for (const exit of scene.exits) {
        const door = scene.hotspots.find((h) => h.id === exit.hotspotId)
        expect(door?.type, exit.exitKey).toBe("door")
        expect(door?.actions, exit.exitKey).toContain("go_through")
        const route = findWalkPath(scene.walkable, scene.spawns.default, door!.standAt)
        expect(cell(route.at(-1)!), exit.exitKey).toEqual(cell(door!.standAt))
        const next = byLocationId.get(exit.to)
        if (!next || next.locationId === loc.id) {
          errors.push(exit.exitKey)
          continue
        }
        const spawn = next.spawns[`from:${loc.id}`] ?? next.spawns.default
        const { row, col } = cell(spawn)
        expect(isWalkableCell(next.walkable, row, col), exit.exitKey).toBe(true)
      }
    }
    expect(errors).toEqual([])
  })

  it("keeps all seven regions as map nodes and routes each incoming door into that region", () => {
    const regions = locations.filter((l) => l.kind === "region")
    expect(regions).toHaveLength(7)
    for (const region of regions) {
      expect(byLocationId.has(region.id)).toBe(false)
      for (const from of region.connection_ids!) {
        // Also covers the inbound Rivervale and Llerivalen links before their packs ship.
        const source = byLocationId.get(from)!
        const key = `${from}->${region.id}`
        const passage = { ...source.exits[0]!, to: region.id, exitKey: key }
        const scene = exploreSceneSchema.parse({ ...source, exits: [passage] })
        const exit = scene.exits[0]!
        expect(exit.exitKey).toBe(key)
        expect(exit.to, key).not.toBe(from)
        expect(region.child_ids, key).toContain(exit.to)
        expect(byLocationId.get(exit.to)?.region, key).toBe(region.region)
      }
    }
  })

  it("does not rewrite ordinary destinations or discard the original unlock, label, and turn cost", () => {
    const source = byLocationId.get("loc-lantern-bridge")!
    const passage: ExploreScene["exits"][number] = {
      ...source.exits[0]!,
      to: "loc-llerivalen",
      label: "Llerivalen",
      turns: 2,
      lockedUntil: "unlock_llerivalen",
      exitKey: "loc-lantern-bridge->loc-llerivalen",
    }
    const scene = exploreSceneSchema.parse({ ...source, exits: [passage, source.exits[0]] })
    expect(scene.exits).toEqual([{ ...passage, to: "loc-sunken-court" }, source.exits[0]])
    expect(passage.to).toBe("loc-llerivalen")
  })
})
