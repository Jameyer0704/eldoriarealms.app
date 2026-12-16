import { describe, expect, it } from "vitest"
import { PLACES } from "@/lib/content/places"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { canvasPosition, localChart, worldPoints } from "@/lib/game/world-canvas"
import { locationScene, mapPinAction } from "@/lib/game/location-scenes"
import { resolveMapArrival, travelGuidance } from "@/lib/game/world-view"
import { travelPrefill } from "@/lib/game/world-map-log"

describe("one-click visual travel", () => {
  it("dispatches every other pin directly instead of previewing it", () => {
    for (const region of worldPoints) {
      expect(mapPinAction({ atlas: true, here: false, blocked: false, walking: false })).toBe("travel")
      for (const point of localChart(region.id as Parameters<typeof localChart>[0]).points) {
        expect(mapPinAction({ atlas: false, here: false, blocked: false, walking: false })).toBe("travel")
        expect(canvasPosition(point.name)).toBeDefined()
      }
    }
    expect(mapPinAction({ atlas: true, here: true, blocked: true, walking: false })).toBe("local")
    expect(mapPinAction({ atlas: false, here: false, blocked: true, walking: false })).toBe("disabled")
    expect(mapPinAction({ atlas: true, here: false, blocked: false, walking: true })).toBe("disabled")
  })

  it("opens each saved landmark as its own scene with canon contacts", () => {
    expect(PLACES).toHaveLength(21)
    for (const site of PLACES) {
      const saved = canvasPosition(site.name)!
      const scene = locationScene(saved.area, saved.id)
      expect(scene?.name).toBe(site.name)
      expect(scene?.lede).toBe(site.lede)
      expect(scene?.contacts.map(npc => npc.name)).toEqual(site.anchors.map(anchor => npcDefinitionById(anchor.npcId)?.name))
      expect(scene?.contacts.length).toBeGreaterThan(0)
    }
    for (const site of PLACES) {
      const action = travelPrefill(site.name)
      expect(travelGuidance(action).includes(`[LOCATION: ${site.name}]`)).toBe(true)
      expect(resolveMapArrival(action, `You enter ${site.name}.`, undefined, false)).toBe(site.name)
      expect(resolveMapArrival(action, `You see ${site.name} in the distance.`, undefined, false)).toBeUndefined()
      expect(resolveMapArrival(action, `You enter ${site.name}.`, undefined, true)).toBeUndefined()
    }
    expect(locationScene("harbor", "tavern")?.contacts[0]?.name).toBe("Miri")
    expect(locationScene("harbor", "tower")?.contacts[0]?.name).toBe("Orren Vale")
    expect(locationScene("harbor", "quay")).toBeUndefined()
    expect(locationScene("rivervale", "rivervale")).toBeUndefined()
    expect(locationScene("silvergale", "rivervale.cider-cellar")).toBeUndefined()
  })
})
