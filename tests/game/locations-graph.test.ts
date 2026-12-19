import { describe, expect, it } from "vitest"
import { DISCOVERED_LOCATION_CAP } from "@/lib/game/world-map-log"
import { placeLabel } from "@/lib/game/place-label"
import { LOCATIONS, resolveLocationId, SAVED_HARBOR_DOCKS_NAME } from "@/lib/game/locations"
import {
  allLocationsReachableFromHarbor,
  hasQuestFlag,
  isExitRevealed,
  reachableLocationIds,
} from "@/lib/game/location-presence"
import { locationById } from "@/lib/game/locations"

describe("locations graph", () => {
  it("has eight starter locations", () => {
    expect(LOCATIONS).toHaveLength(8)
  })

  it("raises discovered location cap to twelve", () => {
    expect(DISCOVERED_LOCATION_CAP).toBe(12)
  })

  it("still labels Lantern Quay as Harbor Docks", () => {
    expect(placeLabel("Lantern Quay")).toBe("Harbor Docks")
  })

  it("keeps saved harbor name as Lantern Quay", () => {
    expect(SAVED_HARBOR_DOCKS_NAME).toBe("Lantern Quay")
    expect(resolveLocationId("Lantern Quay")).toBe("loc_harbor_docks")
    expect(resolveLocationId("Harbor Docks")).toBe("loc_harbor_docks")
  })

  it("reaches every location from harbor when hidden exits are revealed", () => {
    const memory = {
      questFlags: { grove_found: true, manor_garden_door: true },
    }
    expect(allLocationsReachableFromHarbor(memory)).toBe(true)
  })

  it("does not count hidden exits until reveal flags are set", () => {
    const without = reachableLocationIds("loc_harbor_docks", null)
    expect(without.has("loc_moonpetal_grove")).toBe(false)
    const withGrove = reachableLocationIds("loc_harbor_docks", {
      questFlags: { grove_found: true, manor_garden_door: true },
    })
    expect(withGrove.has("loc_moonpetal_grove")).toBe(true)
  })

  it("hides grove exit until grove_found", () => {
    const garden = locationById("loc_moon_garden")
    const hidden = garden.exits.find((e) => e.to === "loc_moonpetal_grove")!
    expect(isExitRevealed(hidden, null)).toBe(false)
    expect(isExitRevealed(hidden, { questFlags: { grove_found: true } })).toBe(true)
    expect(hasQuestFlag({ questFlags: { grove_found: true } }, "grove_found")).toBe(true)
  })
})