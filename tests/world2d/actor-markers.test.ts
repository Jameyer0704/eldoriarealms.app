import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  WORLD2D_ACTORS_CHANGED_EVENT,
  desiredActorMarkers,
  planActorMarkerSync,
  world2dActorMarkerKey,
} from "@/lib/world2d/player/actor-markers"

const ysra = {
  npcId: "ysra-venn",
  hotspotId: "hs-ysra",
  at: { x: 0.69, y: 0.62 },
  facing: "left" as const,
}

const orren = {
  npcId: "orren-vale",
  hotspotId: "hs-orren",
  at: { x: 0.43, y: 0.64 },
  facing: "right" as const,
}

const activeYsraQuest = {
  explore: {
    questProgress: [
      {
        questId: "q-harbor-ysra-crossing",
        status: "active",
        currentStepIds: ["ysra-friend"],
        doneStepIds: [],
        branchChoices: {},
        updatedTurn: 1,
      },
    ],
  },
}

describe("world2d actor marker refresh", () => {
  it("builds desired markers from current visibility and quest state", () => {
    const before = desiredActorMarkers([ysra], {}, 1, 1)
    expect(before.map((row) => row.npcId)).toEqual(["ysra-venn"])
    expect(before[0]?.pinKind).toBe("available")

    const afterReveal = desiredActorMarkers([ysra, orren], activeYsraQuest.explore, 1, 1)
    expect(afterReveal.map((row) => row.npcId).sort()).toEqual(["orren-vale", "ysra-venn"])
    expect(afterReveal.find((row) => row.npcId === "ysra-venn")?.pinKind).toBe("in-progress")
  })

  it("plans add, remove, and pin updates without a region change", () => {
    const current = desiredActorMarkers([ysra], {}, 1, 1)
    const desired = desiredActorMarkers([orren], activeYsraQuest.explore, 1, 1)
    const plan = planActorMarkerSync(current, desired)

    expect(plan.remove).toEqual(["ysra-venn"])
    expect(plan.add.map((row) => row.npcId)).toEqual(["orren-vale"])
    expect(plan.update).toEqual([])
    expect(plan.unchanged).toEqual([])
  })

  it("updates a quest pin in place when progress changes", () => {
    const current = desiredActorMarkers([ysra], {}, 1, 1)
    const desired = desiredActorMarkers([ysra], activeYsraQuest.explore, 1, 1)
    const plan = planActorMarkerSync(current, desired)

    expect(plan.remove).toEqual([])
    expect(plan.add).toEqual([])
    expect(plan.update).toHaveLength(1)
    expect(plan.update[0]?.npcId).toBe("ysra-venn")
    expect(plan.update[0]?.pinKind).toBe("in-progress")
  })

  it("is idempotent when visibility and quest state are unchanged", () => {
    const current = desiredActorMarkers([ysra, orren], activeYsraQuest.explore, 1, 1)
    const again = desiredActorMarkers([ysra, orren], activeYsraQuest.explore, 1, 1)
    const first = planActorMarkerSync(current, again)
    expect(first.add).toEqual([])
    expect(first.remove).toEqual([])
    expect(first.update).toEqual([])
    expect(first.unchanged.map((row) => row.npcId).sort()).toEqual(["orren-vale", "ysra-venn"])

    const second = planActorMarkerSync(again, again)
    expect(second).toEqual(first)
  })

  it("changes the actor key when visibility or quest memory changes", () => {
    const base = world2dActorMarkerKey([ysra], {})
    expect(world2dActorMarkerKey([ysra, orren], {})).not.toBe(base)
    expect(world2dActorMarkerKey([ysra], activeYsraQuest.explore)).not.toBe(base)
    expect(world2dActorMarkerKey([ysra], {})).toBe(base)
  })

  it("keeps region-only boot and subscribes the scene to actor changes", () => {
    const src = readFileSync(
      path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
      "utf8",
    )
    expect(src).toMatch(/\}, \[regionId, mapBootKey\]\)/)
    expect(src).toContain("WORLD2D_ACTORS_CHANGED_EVENT")
    expect(src).toContain("planActorMarkerSync")
    expect(src).toContain("reconcileFallbackNpcs")
    expect(src).toContain("visibleNpcSpawnsRef.current")
    expect(src).toContain("storyMemoryRef.current")
    expect(src).not.toMatch(/visibleNpcSpawns:\s*visibleNpcSpawnsRef\.current/)
    expect(src).not.toMatch(/storyMemory:\s*storyMemoryRef\.current/)
    expect(WORLD2D_ACTORS_CHANGED_EVENT).toBe("eldoria-world2d-actors-changed")
  })
})
