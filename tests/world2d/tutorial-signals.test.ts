import { describe, expect, it } from "vitest"
import { classifyHotspotInteract, classifyUiLabel, isMoveKey } from "@/lib/world2d/tutorial"

describe("learn signal classification", () => {
  it("maps Rivervale hotspots to talk, inspect, and pickup", () => {
    expect(classifyHotspotInteract("hs-npc-kael-thornmantle")).toEqual({
      type: "talk",
      npcId: "kael-thornmantle",
      hotspotId: "hs-npc-kael-thornmantle",
    })
    expect(classifyHotspotInteract("hs-toll-slate")?.type).toBe("inspect")
    expect(classifyHotspotInteract("hs-lantern-charm")).toMatchObject({
      type: "pickup",
      itemId: "i-rv-silver-lantern-charm",
    })
    expect(classifyHotspotInteract("hs-exit-harbor-docks")).toBeNull()
  })

  it("treats WASD and journal labels as tutorial signals", () => {
    expect(isMoveKey("ArrowLeft")).toBe(true)
    expect(isMoveKey("e")).toBe(false)
    expect(classifyUiLabel("Quests")).toEqual({ type: "journal" })
  })
})
