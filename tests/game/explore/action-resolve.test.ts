import { describe, expect, it, afterEach } from "vitest"

import { clearExploreActionIdempotencyCache, resolveExplorePlayerAction } from "@/lib/game/explore/action-resolve"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { PlayerAction } from "@/lib/game/explore/schema"

const scene = () => sceneForRenderer(requireExploreSceneByLocationId("loc-harbor-docks"))

function action(partial: Partial<PlayerAction>): PlayerAction {
  return {
    id: partial.id ?? "act-test-1",
    sessionId: "sess-test",
    source: "radial",
    verb: partial.verb ?? "inspect",
    clientTurn: partial.clientTurn ?? 0,
    ...partial,
  }
}

afterEach(() => {
  clearExploreActionIdempotencyCache()
})

describe("resolveExplorePlayerAction", () => {
  it("grants loot on pick_up without narration dependency", () => {
    const bead = scene().hotspots.find((h) => h.id === "hs-salt-glass-bead")!
    const result = resolveExplorePlayerAction(
      {
        action: action({
          verb: "pick_up",
          target: { kind: "loot", id: bead.id },
        }),
        locationId: "loc-harbor-docks",
      },
      scene(),
    )
    expect(result.refused).toBeUndefined()
    expect(result.applied.some((e) => e.type === "grant_item" && e.itemId === "i_salt_glass_bead")).toBe(true)
  })

  it("hides cove exit until the reveal flag is set", () => {
    const cove = scene().hotspots.find((h) => h.id === "hs-exit-ysras-cove" || h.id === "hs-exit-cove")
    if (!cove) throw new Error("expected harbor cove exit hotspot")
    const hidden = resolveExplorePlayerAction(
      {
        action: action({
          verb: "go_through",
          target: { kind: "door", id: cove.id },
        }),
        locationId: "loc-harbor-docks",
        conditionContext: { questFlags: {} },
      },
      scene(),
    )
    expect(hidden.refused?.reason).toMatch(/not here/i)

    const unlocked = resolveExplorePlayerAction(
      {
        action: action({
          id: "act-cove-open",
          verb: "go_through",
          target: { kind: "door", id: cove.id },
        }),
        locationId: "loc-harbor-docks",
        conditionContext: { questFlags: { ysra_cove_unlocked: true } },
      },
      scene(),
    )
    expect(unlocked.applied.some((e) => e.type === "travel" && e.locationId === "loc-ysras-cove")).toBe(true)
  })

  it("returns the same result for duplicate action ids", () => {
    const register = scene().hotspots.find((h) => h.id === "hs-tide-register")!
    const payload = {
      action: action({
        id: "dup-id",
        verb: "inspect",
        target: { kind: "object", id: register.id },
      }),
      locationId: "loc-harbor-docks",
    }
    const first = resolveExplorePlayerAction(payload, scene())
    const second = resolveExplorePlayerAction(payload, scene())
    expect(second).toEqual(first)
  })

  it("rejects hotspots whose standAt is not walkable", () => {
    const broken = {
      ...scene(),
      hotspots: [
        {
          ...scene().hotspots[0]!,
          id: "hs-bad",
          standAt: { x: 0.02, y: 0.05 },
        },
      ],
    }
    const result = resolveExplorePlayerAction(
      {
        action: action({ verb: "inspect", target: { kind: "object", id: "hs-bad" } }),
        locationId: "loc-harbor-docks",
      },
      broken,
    )
    expect(result.refused?.reason).toMatch(/blocked|walk grid/i)
  })
})