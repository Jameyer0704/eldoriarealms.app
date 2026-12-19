import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import {
  buildDiscoveredLocations,
  DISCOVERED_LOCATION_CAP,
  travelPrefill,
} from "@/lib/game/world-map-log"

describe("world map log", () => {
  it("never throws on malformed memory", () => {
    for (const memory of [
      null,
      undefined,
      "Rivervale",
      [],
      { places: "Rivervale" },
      { scene: null },
      { scene: { where: 4 } },
      { places: [1, null, "  ", "Rivervale"] },
    ]) {
      expect(() => buildDiscoveredLocations({ memory })).not.toThrow()
    }
    const rows = buildDiscoveredLocations({ memory: { places: [1, null, "  ", "Rivervale"] } })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.name).toBe("Rivervale")
    expect(rows[0]?.current).toBe(true)
    expect(rows[0]?.visits).toBe(1)
  })

  it("dedupes visits and picks the scene as current", () => {
    const memory = {
      scene: { where: "Frosthold" },
      places: ["Rivervale", "Frosthold", "rivervale"],
    }
    const rows = buildDiscoveredLocations({ memory })
    const frost = rows.find((row) => row.name === "Frosthold")
    const river = rows.find((row) => row.name === "Rivervale")
    expect(frost?.current).toBe(true)
    expect(river?.visits).toBe(2)
  })

  it("uses player location when memory is empty", () => {
    const rows = buildDiscoveredLocations({ memory: null, playerLocation: "Emberforge" })
    expect(rows).toHaveLength(1)
    expect(rows[0]?.name).toBe("Emberforge")
    expect(rows[0]?.current).toBe(true)
  })

  it("prefers scene.where over player location", () => {
    const rows = buildDiscoveredLocations({
      memory: { scene: { where: "Silvergale" }, places: [] },
      playerLocation: "Emberforge",
    })
    expect(rows[0]?.name).toBe("Silvergale")
    expect(rows[0]?.current).toBe(true)
  })

  it("counts mentions from facts but not npc secrets", () => {
    const rows = buildDiscoveredLocations({
      memory: {
        scene: { where: "Rivervale" },
        places: ["Rivervale"],
        facts: ["The lanterns of Silvergale still burn"],
        npcs: [{ secret: "Dragonspire vault", lastSeen: "Rivervale" }],
      },
    })
    const silver = rows.find((row) => row.name === "Silvergale")
    expect(silver?.mentions).toBeGreaterThanOrEqual(1)
    expect(silver?.visits).toBe(0)
    expect(silver?.context?.includes("Silvergale")).toBe(true)
    expect(rows.some((row) => row.name === "Dragonspire")).toBe(false)

    const withSeen = buildDiscoveredLocations({
      memory: {
        scene: { where: "Rivervale" },
        places: ["Rivervale"],
        npcs: [{ lastSeen: "Dragonspire" }],
      },
    })
    expect(withSeen.some((row) => row.name === "Dragonspire")).toBe(true)
  })

  it("caps rows and drops oversized place names", () => {
    const long = "x".repeat(200)
    const ok80 = "y".repeat(80)
    const places = [
      "Alpha",
      "Beta",
      "Gamma",
      "Delta",
      "Epsilon",
      "Zeta",
      "Eta",
      "Theta",
      long,
      ok80,
    ]
    const rows = buildDiscoveredLocations({
      memory: {
        scene: { where: "Rivervale" },
        places: ["Rivervale", ...places],
        facts: [`A scout returned from ${ok80}.`],
      },
    })
    expect(rows.length).toBeLessThanOrEqual(DISCOVERED_LOCATION_CAP)
    expect(rows[0]?.current).toBe(true)
    expect(rows.some((row) => row.name === ok80)).toBe(true)
    expect(rows.some((row) => row.name === long)).toBe(false)
  })

  it("keeps a free-form place that only contains an official name", () => {
    const rows = buildDiscoveredLocations({
      memory: {
        places: ["North of Frosthold", "Frosthold"],
      },
    })
    const custom = rows.find((row) => row.name === "North of Frosthold")
    const town = rows.find((row) => row.name === "Frosthold")
    expect(custom).toBeDefined()
    expect(custom?.current).toBe(false)
    expect(town?.current).toBe(true)
    expect(rows.filter((row) => row.name === "Frosthold")).toHaveLength(1)
    expect(travelPrefill(custom!.name)).toBe("I set out for North of Frosthold.")
  })

  it("formats travel prefill copy", () => {
    expect(travelPrefill("Frosthold")).toBe("I set out for Frosthold.")
    expect(travelPrefill("  The Ashbound Marches. ")).toBe("I set out for The Ashbound Marches.")
    expect(travelPrefill("\n")).toBe("I set out for the road ahead.")
  })

  it("stays pure with no model or network calls", () => {
    const source = fs.readFileSync(path.join(process.cwd(), "lib/game/world-map-log.ts"), "utf8")
    expect(source).not.toMatch(/generateText|fetch\(|\/api\/dm/)
  })
})