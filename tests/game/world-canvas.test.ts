import { readFileSync } from "node:fs"
import { expect, it } from "vitest"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { PLACES } from "@/lib/content/places"
import { canvasPosition, harborPoints, localChart, localMapPaintings, spriteShift, worldPoints } from "@/lib/game/world-canvas"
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

/** Harbor pins that still lacked travel guidance on 6c8804a; explore f509182 adds exact-name routing (not the N1 quay/court/garden proposal below). */
const HARBOR_PINS_PENDING_TRAVEL_GUIDANCE = new Set<string>()

/**
 * Proposed world-view patch (do not apply here — world-view.ts is Explore-owned):
 * - Extend `requestedStop` destination regexes for salt market, maren manor, moonpetal grove
 * - Map each to a `Place` or add `STOP_TO_LOCATION` entries so travelGuidance emits [LOCATION: …]
 */
const PROPOSED_WORLD_VIEW_TRAVEL_DIFF = `
--- a/lib/game/world-view.ts
+++ b/lib/game/world-view.ts
@@ requestedStop destination checks (after salt archive):
+  if (/^salt market$/.test(destination)) return "quay" // or new graph Place key
+  if (/^maren manor$/.test(destination)) return "court"
+  if (/^moonpetal grove$/.test(destination)) return "garden"
`.trim()

function mapTapTravelPath(pin: (typeof harborPoints)[number]) {
  const route = travelGuidance(travelPrefill(pin.name))
  return { route, pin }
}

const harborPinsWithTravelGuidance = harborPoints.filter((p) => !HARBOR_PINS_PENDING_TRAVEL_GUIDANCE.has(p.id))

it.each(harborPinsWithTravelGuidance)("matches typed and tapped $id travel only on an actual arrival", p => {
  const { route } = mapTapTravelPath(p)
  expect(route).toBe(travelGuidance("I go to " + p.label))
  expect(canvasPosition(parseDMResponse(route).newLocation!)).toEqual({ area: "harbor", id: p.id })
  expect(travelGuidance("I never go to " + p.label)).toBe("")
})

it.each(harborPoints.filter((p) => HARBOR_PINS_PENDING_TRAVEL_GUIDANCE.has(p.id)))(
  "records empty travel guidance for $id until world-view knows the harbor graph stop",
  (p) => {
    const route = travelGuidance(travelPrefill(p.name))
    expect(route, PROPOSED_WORLD_VIEW_TRAVEL_DIFF).toBe("")
  },
)

it.each([
  ["Salt Market", "salt-market"],
  ["Maren Manor", "maren-manor"],
  ["Moonpetal Grove", "moonpetal-grove"],
  ["Salt Archive", "salt-archive"],
] as const)("pins harbor graph location %s", (name, id) => {
  expect(canvasPosition(name)).toEqual({ area: "harbor", id })
})

it("keeps unknown-location fixture High Meridian Library undefined", () => {
  expect(canvasPosition("High Meridian Library")).toBeUndefined()
})

it("does not put a custom location at the default town", () => {
  expect(canvasPosition("Lantern Quay")).toEqual(canvasPosition("Harbor Docks"))
  expect(travelGuidance("I want to go to the bar")).toBe(travelGuidance(travelPrefill("The Lantern & Lark")))
})

const harborLabelLookalikes: Array<[string, ReturnType<typeof canvasPosition>]> = [
  ["The road to Salt Market", undefined],
  ["Llerivalen — Maren Manor", canvasPosition("Llerivalen")],
  ["the manor", undefined],
  ["the market", undefined],
  ["the grove", undefined],
  ["the archive", undefined],
]

it.each(harborLabelLookalikes)("canvasPosition lookalike unchanged: %s", (input, expected) => {
  expect(canvasPosition(input)).toEqual(expected)
})

it.each(ELDORIA_REGIONS.map((r) => r.name as string))(
  "canvasPosition(%s) still resolves to the region pin",
  (name) => {
    expect(canvasPosition(name)).toEqual({ area: ELDORIA_REGIONS.find((r) => r.name === name)!.id, id: ELDORIA_REGIONS.find((r) => r.name === name)!.id })
  },
)

it("keeps harbor map labels from crowding each other", () => {
  const labels = harborPoints.map((p) => [p.lx, p.ly] as const)
  let min = Number.POSITIVE_INFINITY
  for (let i = 0; i < labels.length; i++) {
    for (let j = i + 1; j < labels.length; j++) {
      const dx = labels[i]![0] - labels[j]![0]
      const dy = labels[i]![1] - labels[j]![1]
      min = Math.min(min, Math.hypot(dx, dy))
    }
  }
  expect(min).toBeGreaterThanOrEqual(55)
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
  expect(resolveMapArrival(act, "You walk into the tavern to ask about the Iron Gate.", undefined, false)).toBeUndefined()
  expect(resolveMapArrival(act, "You reach the Iron Gate.", "Silkwood", false)).toBe("Silkwood")
})

it("keeps the play map styled, including the tavern door", () => {
  const css = readFileSync("components/game/world-canvas.module.css", "utf8")
  expect(css.startsWith(".stage")).toBe(true)
  expect(css).toMatch(/\.pin \{/)
  expect(css).toMatch(/\.chart \{/)
  expect(css).toMatch(/\.interior \{/)
  expect(css).toMatch(/\.door \{/)
  expect(css).not.toMatch(/^undefined/m)
})

it("puts the hero on the landmark when a regional label still names that place", () => {
  expect(canvasPosition("Llerivalen — The Masked Gallery")).toEqual({
    area: "llerivalen",
    id: "llerivalen.masked-gallery",
  })
  expect(canvasPosition("The road to the Iron Gate")).toBeUndefined()
  expect(canvasPosition("Llerivalen — the Sunken Court")?.id).toBe("llerivalen")
})

it("scales the walk into screen pixels so the hero stays on the chart", () => {
  expect(spriteShift(-244, 168, 0.5, 0.5)).toBe("translate(-122px,84px)")
})

it("moves the hero when the narrator walks them into the tapped place without a location tag", () => {
  const act = travelPrefill("The Masked Gallery")
  const location = resolveMapArrival(
    act,
    "You follow the flooded lamps and walk into the Masked Gallery, and it is not empty.",
    undefined,
    false,
  )
  expect(location).toBe("The Masked Gallery")
  expect(canvasPosition(location!)).toEqual({ area: "llerivalen", id: "llerivalen.masked-gallery" })
})