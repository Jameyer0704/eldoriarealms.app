import { expect, it } from "vitest"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { PLACES } from "@/lib/content/places"
import { canvasPosition, harborPoints, localChart, localMapPaintings, worldPoints } from "@/lib/game/world-canvas"
import { travelPrefill } from "@/lib/game/world-map-log"
import { resolveMapArrival, travelGuidance } from "@/lib/game/world-view"
import { parseDMResponse } from "@/lib/game/response-parser"

it.each(ELDORIA_REGIONS)("keeps $id and each of its landmarks reachable through one saved location", region => {
  const pin = worldPoints.find(point => point.id === region.id)!
  expect(canvasPosition(region.name)?.area).toBe(region.id)
  const places = PLACES.filter(place => place.regionId === region.id)
  const local = localChart(region.id).points
  expect(local.map(p => p.id)).toEqual([region.id, ...places.map(p => p.id)])
  for (const p of [pin, ...local]) {
    const tag = "[LOCATION: " + p.name + "]"
    expect(travelGuidance(travelPrefill(p.name))).toContain(tag)
    expect(travelGuidance("I go to " + p.label)).toContain(tag)
    expect(canvasPosition(parseDMResponse(tag).newLocation!)).toEqual({ area: region.id, id: p.id })
  }
})

it.each(harborPoints)("matches typed and tapped $id travel only on an actual arrival", p => {
  const route = travelGuidance(travelPrefill(p.name))
  expect(route).toBe(travelGuidance("I go to " + p.label))
  expect(canvasPosition(parseDMResponse(route).newLocation!)).toEqual({ area: "harbor", id: p.id })
  expect(travelGuidance("I never go to " + p.label)).toBe("")
})

it("does not put a custom location at the default town", () => {
  expect(canvasPosition("High Meridian Library")).toBeUndefined()
  expect(canvasPosition("Lantern Quay")).toEqual(canvasPosition("Harbor Docks"))
  expect(travelGuidance("I want to go to the bar")).toBe(travelGuidance(travelPrefill("The Lantern & Lark")))
})


it("assigns each region and Harbor Docks a distinct painted panel", () => {
  const areas = ["harbor", ...ELDORIA_REGIONS.map(region => region.id)] as const
  const frames = areas.map(area => {
    const { src, column, row } = localMapPaintings[area]
    expect(src).toMatch(/^\/images\/eldoria-regional-plates-[ab]\.webp$/)
    expect([0, 1]).toContain(column)
    expect([0, 1]).toContain(row)
    return [src, column, row].join(":")
  })
  expect(new Set(frames).size).toBe(8)
})

it("saves a confirmed map arrival even if the narrator drops the location tag", () => {
  const act = travelPrefill("Frosthold — Blackmere Castle")
  const location = resolveMapArrival(act, "You arrive at Blackmere Castle as night falls.", undefined, false)
  expect(location).toBe("Frosthold — Blackmere Castle")
  expect(canvasPosition(location!)).toEqual({ area: "frosthold", id: "frosthold" })

  const landmark = resolveMapArrival("I go to the Iron Gate.", "You reach the Iron Gate at dusk.", undefined, false)
  expect(canvasPosition(landmark!)).toEqual({ area: "frosthold", id: "frosthold.iron-gate" })
})

it("does not move the map on a pending roll, a conditional or a mere mention", () => {
  const act = "I go to the Iron Gate."
  expect(resolveMapArrival(act, "You arrive at the Iron Gate.", undefined, true)).toBeUndefined()
  expect(resolveMapArrival(act, "If you reach the Iron Gate, announce your party.", undefined, false)).toBeUndefined()
  expect(resolveMapArrival(act, "You see the Iron Gate in the distance.", undefined, false)).toBeUndefined()
  expect(resolveMapArrival(act, "You reach the road to the Iron Gate.", undefined, false)).toBeUndefined()
  expect(resolveMapArrival(act, "You reach the Iron Gate.", "Silkwood", false)).toBe("Silkwood")
})
