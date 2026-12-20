import { describe, expect, it } from "vitest"

import type { ConditionContext } from "@/lib/game/explore/conditions"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import {
  isHotspotLootTaken,
  lootLinesFromHotspot,
  resolveLootHotspot,
} from "@/lib/game/explore/loot"

const scene = requireExploreSceneByLocationId("loc-harbor-docks")

const baseCtx = (): ConditionContext => ({
  time: "morning",
  allowMature: true,
  questFlags: {},
  inventoryItemIds: new Set(),
  bondStages: {},
})

describe("explore loot hotspots", () => {
  it("normalizes loot item ids from scene content", () => {
    const bead = scene.hotspots.find((h) => h.id === "hs-salt-glass-bead")!
    const lines = lootLinesFromHotspot(bead)
    expect(lines[0]?.itemId).toBe("i_salt_glass_bead")
  })

  it("grants crate loot once and respects takenLoot", () => {
    const crates = scene.hotspots.find((h) => h.id === "hs-crates")!
    const taken: string[] = []
    const first = resolveLootHotspot({
      scene,
      hotspot: crates,
      takenLoot: taken,
      ctx: baseCtx(),
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.effects[0]).toEqual({ type: "grant_item", itemId: "i_ferry_rope_bracelet", qty: 1 })
    expect(first.takenLootHotspotId).toBe("hs-crates")

    const second = resolveLootHotspot({
      scene,
      hotspot: crates,
      takenLoot: ["hs-crates"],
      ctx: baseCtx(),
    })
    expect(second.ok).toBe(false)
    expect(isHotspotLootTaken("hs-crates", ["hs-crates"])).toBe(true)
  })

  it("refuses locked containers", () => {
    const locked = scene.hotspots.find((h) => h.lockedWhen)?.lockedWhen
      ? scene.hotspots.find((h) => h.lockedWhen)
      : {
          id: "hs-test-lock",
          type: "container" as const,
          label: "Locked",
          shape: { kind: "rect" as const, x: 0.1, y: 0.1, w: 0.1, h: 0.1 },
          standAt: scene.spawns.default,
          defaultAction: "open" as const,
          actions: ["open" as const],
          lockedWhen: {
            flag: "vault_shelf_unlocked",
            flagValue: false,
            reason: "Sealed.",
          },
          loot: [{ itemId: "i-ink-and-quill", qty: 1 }],
          once: true,
        }

    const out = resolveLootHotspot({
      scene,
      hotspot: locked!,
      takenLoot: [],
      ctx: { ...baseCtx(), questFlags: { vault_shelf_unlocked: false } },
    })
    expect(out.ok).toBe(false)
    if (out.ok) return
    expect(out.refusal.code).toBe("locked")
  })
})