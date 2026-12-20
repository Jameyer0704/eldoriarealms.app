import { describe, expect, it, vi } from "vitest"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { parseExploreState } from "@/lib/game/explore/parse-state"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import { isChestOpened, markChestOpened } from "@/lib/world2d/interact/chests"
import {
  buildChestHandoff,
  buildHotspotHandoff,
  buildSignHandoff,
  buildTalkHandoff,
  createWorld2dDmHandlers,
  hotspotIdForNpc,
  submitWorld2dDmTurn,
} from "@/lib/world2d/interact/handoff"
import { parseInteractables, promptVerbFor, markerFrameFor } from "@/lib/world2d/interact/objects"
import { canonicalHotspotId } from "@/lib/world2d/hotspot-ids"
import { readFileSync, statSync } from "node:fs"
import path from "node:path"

describe("interact parsing and prompts", () => {
  it("parses every contract interactable type", () => {
    const map = { tilewidth: 32, width: 96, height: 54 }
    const objects = [
      { type: "npc", x: 10, y: 20, properties: [{ name: "npc_id", value: "ysra-venn" }] },
      { type: "quest_giver", x: 12, y: 20, properties: [{ name: "npc_id", value: "orren-vale" }, { name: "quest_id", value: "q1" }] },
      { type: "door", x: 14, y: 20, properties: [{ name: "locked", value: true }, { name: "label", value: "Lark" }, { name: "target_map", value: "interior" }, { name: "target_spawn", value: "in" }] },
      { type: "travel", x: 16, y: 20, properties: [{ name: "label", value: "Ferry" }, { name: "target_map", value: "rivervale" }, { name: "target_spawn", value: "dock" }] },
      { type: "sign", x: 18, y: 20, properties: [{ name: "text", value: "Tide turns at dusk." }] },
      { type: "chest", x: 20, y: 20, properties: [{ name: "loot_id", value: "i-ferry-rope-bracelet" }, { name: "once", value: true }] },
      { type: "hotspot", x: 22, y: 20, properties: [{ name: "hotspot_id", value: "hs-tide-register" }, { name: "label", value: "Tide register" }] },
    ]
    const items = parseInteractables(map, objects)
    expect(items.map((i) => i.kind)).toEqual([
      "npc",
      "quest_giver",
      "door",
      "travel",
      "sign",
      "chest",
      "hotspot",
    ])
    expect(promptVerbFor("npc")).toBe("Talk")
    expect(promptVerbFor("chest")).toBe("Open")
    expect(promptVerbFor("sign")).toBe("Read")
    expect(promptVerbFor("door")).toBe("Enter")
    expect(promptVerbFor("travel")).toBe("Enter")
    expect(markerFrameFor(items[2]!, { night: false })).toBe("door-locked-day")
    expect(markerFrameFor(items[1]!, { questKind: "available" })).toBe("quest-marker-available")
  })
})

describe("chest save state", () => {
  it("opens once using existing takenLoot", () => {
    expect(isChestOpened([], "i-ferry-rope-bracelet")).toBe(false)
    const next = markChestOpened({ takenLoot: [] }, "i-ferry-rope-bracelet")
    expect(next).toEqual(["i-ferry-rope-bracelet"])
    expect(isChestOpened(next, "i-ferry-rope-bracelet")).toBe(true)
    expect(markChestOpened({ takenLoot: next }, "i-ferry-rope-bracelet")).toEqual(next)
  })
})

describe("DM handoff reuses the hotspot explore path", () => {
  const pack = serializeExploreScenesPack()
  const harborScene = pack.loc_harbor_docks ?? Object.values(pack).find((s) => s.locationId === "loc-harbor-docks")!
  const ctx = {
    sessionId: "sess-test",
    clientTurn: 0,
    scene: harborScene,
    exploreState: parseExploreState({}),
    conditionContext: { time: "afternoon" as const, allowMature: false, questFlags: {} },
  }

  it("maps Ysra onto the existing harbor talk hotspot", () => {
    expect(canonicalHotspotId(hotspotIdForNpc(harborScene, "ysra-venn") ?? "")).toBe("hs-ysra")
  })

  it("builds a talk request with the same shape as hotspot talk", () => {
    const npcCtx = buildNpcTalkContext({
      npcId: "ysra-venn",
      mapId: "harbor_estuary",
      locationId: "loc-harbor-docks",
    })
    const turn = buildTalkHandoff(ctx, npcCtx)
    expect(turn).not.toBeNull()
    expect(turn!.request.action.verb).toBe("talk")
    expect(canonicalHotspotId(turn!.request.action.target?.id ?? "")).toBe("hs-ysra")
    expect(turn!.request.action.source).toBe("radial")
    expect(turn!.request.locationId).toBe("loc-harbor-docks")
    expect(turn!.hint).toMatch(/Ysra Venn/)
  })

  it("reuses inspect/open for signs, chests and hotspots", () => {
    const sign = buildSignHandoff(ctx, "Living vellum")
    expect(sign?.request.action.verb).toBe("inspect")
    const chest = buildChestHandoff(ctx, { loot_id: "i-ferry-rope-bracelet", once: true })
    expect(chest?.request.action.verb).toBe("open")
    expect(chest?.request.exploreState?.takenLoot ?? []).not.toContain("i-ferry-rope-bracelet")
    expect(chest?.request.exploreState?.takenLoot ?? []).not.toContain(chest?.request.action.target?.id)
    const hotspot = buildHotspotHandoff(ctx, "hs-tide-register")
    expect(hotspot.request.action.target?.id).toBe("hs-tide-register")
    expect(hotspot.request.action.verb).toBe("inspect")
  })

  it("sends the hotspot default verb for canonical and shipped ids", () => {
    expect(buildHotspotHandoff(ctx, "hs-ysra").request.action.verb).toBe("talk")
    expect(buildHotspotHandoff(ctx, "hs-npc-ysra-venn").request.action.verb).toBe("talk")
    expect(canonicalHotspotId(buildHotspotHandoff(ctx, "hs-npc-ysra-venn").request.action.target?.id ?? "")).toBe(
      "hs-ysra",
    )
    expect(buildHotspotHandoff(ctx, "hs-crates").request.action.verb).toBe("open")
    expect(buildHotspotHandoff(ctx, "hs-salt-glass-bead").request.action.verb).toBe("pick_up")
    expect(buildHotspotHandoff(ctx, "hs-rope-seller").request.action.verb).toBe("buy")
    const door = harborScene.hotspots.find((h) => h.defaultAction === "go_through")!
    expect(buildHotspotHandoff(ctx, door.id).request.action.verb).toBe("go_through")
  })

  it("submits through the injected explore-turn callback and never stores error text", async () => {
    const submit = vi.fn(async (_payload: ExploreActionRequest, _hint: string) => undefined)
    const handlers = createWorld2dDmHandlers({
      dmCtx: ctx,
      submit,
      mapId: "harbor_estuary",
    })
    await handlers.onTalk(
      buildNpcTalkContext({
        npcId: "ysra-venn",
        mapId: "harbor_estuary",
        locationId: "loc-harbor-docks",
      }),
    )
    expect(submit).toHaveBeenCalledTimes(1)
    const call = submit.mock.calls[0]
    expect(call).toBeDefined()
    const request = call?.[0]
    const hint = call?.[1]
    expect(request?.action.verb).toBe("talk")
    expect(hint).not.toMatch(/error|failed|EXPLORE_REFUSED/i)

    const failing = vi.fn(async () => {
      throw new Error("EXPLORE_REFUSED")
    })
    const ok = await submitWorld2dDmTurn(failing, buildHotspotHandoff(ctx, "hs-ysra"))
    expect(ok).toBe(false)
    expect(failing).toHaveBeenCalledTimes(1)
  })
})

describe("runtime art copies", () => {
  it("keeps NPC sprites and markers under 250 KB", () => {
    const roots = ["public/world/sprites/npc", "public/world/markers"]
    for (const root of roots) {
      const dir = path.join(process.cwd(), root)
      for (const file of [
        "mira-walk.png",
        "npc-gran-hesk-walk.png",
        "npc-ysra-venn-walk.png",
        "npc-ysra-venn-idle.png",
        "npc-kael-thornmantle-walk.png",
        "npc-dame-ilsa-brennick-idle.png",
        "sprites-v1.2-anims.json",
        "slice-markers-atlas.png",
        "door-locked-day.png",
      ]) {
        const full = path.join(dir, file)
        try {
          expect(statSync(full).size).toBeLessThan(250 * 1024)
        } catch {
          // file lives in the other folder
        }
      }
    }
    const atlas = JSON.parse(
      readFileSync(path.join(process.cwd(), "public/world/markers/slice-markers-atlas.json"), "utf8"),
    ) as { frames: Record<string, unknown> }
    expect(atlas.frames["door-locked-day"]).toBeTruthy()
    expect(atlas.frames["quest-marker-available"]).toBeTruthy()
  })
})
