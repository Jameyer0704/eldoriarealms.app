import { readdirSync, readFileSync } from "node:fs"
import { join } from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import { regionMapUrl } from "@/lib/world2d/tile-manifest"
import { existsSync } from "node:fs"
import { createWorldClock, hourFromElapsed, timeOfDayFromHour, WORLD_DAY_LENGTH_MS } from "@/lib/world2d/ambient/clock"
import { startLivingWorld } from "@/lib/world2d/ambient/living"
import { findWorldTintHook, worldTintFor } from "@/lib/world2d/ambient/tint"
import { weatherFor } from "@/lib/world2d/ambient/weather"
import { wildlifeFor } from "@/lib/world2d/ambient/wildlife"
import {
  clearWorldRegionCache,
  clearWorldRegionHooks,
  fallbackSpawn,
  getWorldRegion,
  listWorldRegions,
  loadWorldRegion,
  parseWorldRegionMap,
  pickRandomValidSpawn,
  planWorldRegionTransition,
  readWorldRegionSave,
  regionsAreConnected,
  registerWorldRegionHooks,
  requestWorldEncounter,
  requestWorldItemPickup,
  resolveRegionSpawn,
  rollWorldEvent,
  streamWorldRegion,
  validateWorldRegionMap,
  worldRegionMapUrl,
  worldRegionVisual,
  writeWorldRegionSave,
} from "@/lib/world2d/regions"
import { createPhaserFadeAdapter } from "@/lib/world2d/regions/phaser-fade-adapter"
import type { TiledMapJson } from "@/lib/world2d/player/map-contract"
import type { CollisionGrid } from "@/lib/world2d/types"

const mapsDir = join(process.cwd(), "public/game/maps")

const REGION_IDS = ["rivervale", "whisperwood", "harbor_estuary", "saltcrypt"] as const

function loadSliceMap(regionId: (typeof REGION_IDS)[number]): TiledMapJson {
  return JSON.parse(readFileSync(join(mapsDir, `${regionId}.tmj`), "utf8")) as TiledMapJson
}

function floodReachable(collision: CollisionGrid, startX: number, startY: number): Set<string> {
  const seen = new Set<string>()
  if (!collision.walkable[startY]?.[startX]) return seen
  const queue: Array<[number, number]> = [[startX, startY]]
  seen.add(`${startX},${startY}`)
  while (queue.length) {
    const [x, y] = queue.pop()!
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ] as const) {
      const nx = x + dx
      const ny = y + dy
      const key = `${nx},${ny}`
      if (!collision.walkable[ny]?.[nx] || seen.has(key)) continue
      seen.add(key)
      queue.push([nx, ny])
    }
  }
  return seen
}

afterEach(() => {
  clearWorldRegionCache()
  clearWorldRegionHooks()
})

describe("world region registry", () => {
  it("lists Rivervale and Whisperwood as the slice and keeps Harbor plus Saltcrypt registered", () => {
    expect(listWorldRegions({ sliceOnly: true }).map((region) => region.id)).toEqual(["rivervale", "whisperwood"])
    expect(listWorldRegions().map((region) => region.id)).toEqual([
      "rivervale",
      "whisperwood",
      "harbor_estuary",
      "saltcrypt",
    ])
    expect(worldRegionMapUrl("whisperwood")).toBe("/game/maps/whisperwood.tmj")
    expect(worldRegionMapUrl("maps/rivervale.tmj")).toBe("/game/maps/rivervale.tmj")
    expect(getWorldRegion("nope")).toBeNull()
  })

  it("connects the slice gates both ways and leaves the shipped host maps first", () => {
    expect(regionsAreConnected("rivervale", "whisperwood")).toBe(true)
    expect(regionsAreConnected("whisperwood", "rivervale")).toBe(true)
    expect(regionsAreConnected("whisperwood", "harbor_estuary")).toBe(true)
    expect(regionsAreConnected("harbor_estuary", "whisperwood")).toBe(true)
    expect(regionsAreConnected("rivervale", "saltcrypt")).toBe(true)
    expect(regionsAreConnected("saltcrypt", "rivervale")).toBe(true)
    expect(regionsAreConnected("whisperwood", "saltcrypt")).toBe(false)
    expect(regionMapUrl("rivervale")).toBe("/world/maps/rivervale.tmj")
    expect(regionMapUrl("whisperwood")).toBe("/game/maps/whisperwood.tmj")
    expect(regionMapUrl("saltcrypt")).toBe("/game/maps/saltcrypt.tmj")
  })
})

describe("world region map validation", () => {
  it("accepts the Rivervale and Whisperwood slice maps", () => {
    const rivervale = loadSliceMap("rivervale")
    const whisperwood = loadSliceMap("whisperwood")
    expect(validateWorldRegionMap(rivervale)).toEqual([])
    expect(validateWorldRegionMap(whisperwood)).toEqual([])
  })

  it("accepts Harbor and Saltcrypt and resolves every connected destination spawn", () => {
    const maps = new Map(REGION_IDS.map((regionId) => [regionId, loadSliceMap(regionId)]))
    for (const regionId of REGION_IDS) {
      expect(validateWorldRegionMap(maps.get(regionId)!), regionId).toEqual([])
      const issues = validateWorldRegionMap(maps.get(regionId)!, { destinationMaps: maps }).filter(
        (issue) =>
          issue.code !== "transition_dest_missing" ||
          REGION_IDS.some((id) => issue.message.includes(` ${id}`)),
      )
      expect(issues, regionId).toEqual([])
    }
  })

  it("keeps tileset images and required layers on disk for every region map", () => {
    for (const regionId of REGION_IDS) {
      const map = loadSliceMap(regionId)
      for (const layer of ["ground", "decor", "collision", "above", "objects"]) {
        expect(map.layers.some((entry) => entry.name === layer), `${regionId} ${layer}`).toBe(true)
      }
      for (const tileset of map.tilesets) {
        const image = String(tileset.image ?? "").replace(/^\//, "")
        expect(image, `${regionId} tileset image`).toBeTruthy()
        expect(existsSync(join(process.cwd(), "public", image)), `${regionId} ${image}`).toBe(true)
      }
    }
  })

  it("rejects a destination spawn that lands in a wall", () => {
    const rivervale = loadSliceMap("rivervale")
    const whisperwood = loadSliceMap("whisperwood")
    const collision = whisperwood.layers.find((layer) => layer.name === "collision")
    expect(collision?.data).toBeTruthy()
    const spawn = whisperwood.layers
      .find((layer) => layer.name === "objects")
      ?.objects?.find((object) => object.name === "spawn-from-rivervale")
    const tileX = Number(spawn?.properties && Array.isArray(spawn.properties)
      ? spawn.properties.find((entry) => entry.name === "tile_x")?.value
      : 94)
    const tileY = Number(spawn?.properties && Array.isArray(spawn.properties)
      ? spawn.properties.find((entry) => entry.name === "tile_y")?.value
      : 26)
    collision!.data![tileY * whisperwood.width + tileX] = 288
    const issues = validateWorldRegionMap(rivervale, {
      destinationMaps: new Map([["whisperwood", whisperwood]]),
    })
    expect(issues.some((issue) => issue.code === "transition_dest_wall")).toBe(true)
  })

  it("keeps every slice spawn, warp, and named point of interest reachable", () => {
    for (const regionId of ["rivervale", "whisperwood"] as const) {
      const loaded = parseWorldRegionMap(regionId, loadSliceMap(regionId))
      const start = resolveRegionSpawn(loaded, { spawnKey: "default" })
      const reachable = floodReachable(loaded.collision, start.tileX, start.tileY)
      for (const spawn of loaded.spawns) {
        expect(spawn.tileX, `${regionId} ${spawn.id}`).toBeTypeOf("number")
        expect(reachable.has(`${spawn.tileX},${spawn.tileY}`), `${regionId} spawn ${spawn.id}`).toBe(true)
      }
      for (const door of loaded.doors) {
        if (door.targetMap !== "whisperwood" && door.targetMap !== "rivervale") continue
        const tileX = door.standTileX ?? door.tileX
        const tileY = door.standTileY ?? door.tileY
        expect(reachable.has(`${tileX},${tileY}`), `${regionId} warp ${door.id}`).toBe(true)
      }
    }
  })

  it("keeps Harbor and Saltcrypt spawns and region warps reachable", () => {
    for (const regionId of REGION_IDS) {
      const loaded = parseWorldRegionMap(regionId, loadSliceMap(regionId))
      const start = resolveRegionSpawn(loaded, { spawnKey: "default" })
      const reachable = floodReachable(loaded.collision, start.tileX, start.tileY)
      for (const spawn of loaded.spawns) {
        expect(reachable.has(`${spawn.tileX},${spawn.tileY}`), `${regionId} spawn ${spawn.id}`).toBe(true)
      }
      for (const door of loaded.doors) {
        if (!REGION_IDS.includes(door.targetMap as (typeof REGION_IDS)[number])) continue
        const tileX = door.standTileX ?? door.tileX
        const tileY = door.standTileY ?? door.tileY
        expect(reachable.has(`${tileX},${tileY}`), `${regionId} warp ${door.id}`).toBe(true)
      }
    }
  })
})

describe("world region spawns and transitions", () => {
  it("picks the same walkable spawn for the same seed and falls back to a named key", () => {
    const loaded = parseWorldRegionMap("whisperwood", loadSliceMap("whisperwood"))
    const first = pickRandomValidSpawn(loaded.spawns, loaded.collision, 42)
    const second = pickRandomValidSpawn(loaded.spawns, loaded.collision, 42)
    expect(first).toEqual(second)
    expect(first).toBeTruthy()
    expect(loaded.collision.walkable[first!.tileY]?.[first!.tileX]).toBe(true)
    expect(pickRandomValidSpawn(loaded.spawns, loaded.collision, 7, "moonwell")?.id).toBe("moonwell")
    expect(fallbackSpawn(loaded.spawns, loaded.collision, "missing")?.id).toBe("default")
    expect(resolveRegionSpawn(loaded, { random: true, seed: 42 })).toEqual(first)
  })

  it("plans the Rivervale west gate onto Whisperwood and streams without a page reload", async () => {
    const rivervale = parseWorldRegionMap("rivervale", loadSliceMap("rivervale"))
    const door = rivervale.doors.find((entry) => entry.targetMap === "whisperwood")
    expect(door).toBeTruthy()
    const plan = planWorldRegionTransition(door!, "rivervale")
    expect(plan).toMatchObject({
      targetRegionId: "whisperwood",
      targetSpawn: "from:rivervale",
      targetUrl: "/game/maps/whisperwood.tmj",
      locked: false,
    })

    const fades: string[] = []
    const result = await streamWorldRegion(plan!, {
      fetcher: async (url) => {
        const file = url.split("/").pop()!
        return JSON.parse(readFileSync(join(mapsDir, file), "utf8")) as TiledMapJson
      },
      fade: {
        async fadeOut() {
          fades.push("out")
        },
        async fadeIn() {
          fades.push("in")
        },
      },
    })
    expect(fades).toEqual(["out", "in"])
    expect(result.reloadedPage).toBe(false)
    expect(result.spawn.id).toBe("from:rivervale")
    expect(result.loaded.collision.walkable[result.spawn.tileY]?.[result.spawn.tileX]).toBe(true)

    const back = planWorldRegionTransition(
      result.loaded.doors.find((entry) => entry.targetMap === "rivervale")!,
      "whisperwood",
    )
    expect(back?.targetSpawn).toBe("from:whisperwood")
  })

  it("plans the Whisperwood south shore onto Harbor and the Rivervale stair onto Saltcrypt", () => {
    const whisperwood = parseWorldRegionMap("whisperwood", loadSliceMap("whisperwood"))
    const harborDoor = whisperwood.doors.find((entry) => entry.targetMap === "harbor_estuary")
    expect(planWorldRegionTransition(harborDoor!, "whisperwood")).toMatchObject({
      targetRegionId: "harbor_estuary",
      targetSpawn: "from:whisperwood",
    })
    const rivervale = parseWorldRegionMap("rivervale", loadSliceMap("rivervale"))
    const saltDoor = rivervale.doors.find((entry) => entry.targetMap === "saltcrypt")
    expect(planWorldRegionTransition(saltDoor!, "rivervale")).toMatchObject({
      targetRegionId: "saltcrypt",
      targetSpawn: "from:rivervale",
    })
  })

  it("refuses locked doors and regions that are not connected", () => {
    expect(
      planWorldRegionTransition(
        { targetMap: "whisperwood", targetSpawn: "default", locked: true, label: "closed" },
        "rivervale",
      ),
    ).toBeNull()
    expect(
      planWorldRegionTransition(
        { targetMap: "saltcrypt", targetSpawn: "default", locked: false, label: "ruin" },
        "whisperwood",
      ),
    ).toBeNull()
  })

  it("loads a region through the injected fetcher and caches the parsed contract", async () => {
    let fetches = 0
    const fetcher = async (url: string) => {
      fetches += 1
      const file = url.split("/").pop()!
      return JSON.parse(readFileSync(join(mapsDir, file), "utf8")) as TiledMapJson
    }
    const first = await loadWorldRegion("whisperwood", fetcher)
    const second = await loadWorldRegion("whisperwood", fetcher)
    expect(fetches).toBe(1)
    expect(second).toBe(first)
    expect(first.spawns.length).toBeGreaterThanOrEqual(3)
  })
})

describe("world day and night", () => {
  it("maps an eight-minute day onto dawn, afternoon, dusk, and night", () => {
    expect(WORLD_DAY_LENGTH_MS).toBe(8 * 60 * 1000)
    expect(timeOfDayFromHour(6)).toBe("dawn")
    expect(timeOfDayFromHour(14)).toBe("afternoon")
    expect(timeOfDayFromHour(18)).toBe("dusk")
    expect(timeOfDayFromHour(22)).toBe("night")
    expect(hourFromElapsed(WORLD_DAY_LENGTH_MS / 2)).toBeCloseTo(12, 5)
    const clock = createWorldClock(14)
    expect(clock.state().timeOfDay).toBe("afternoon")
    clock.advance(WORLD_DAY_LENGTH_MS / 4)
    expect(clock.state().timeOfDay).toBe("night")
  })

  it("publishes time of day and calls the ENG-A tint hook when the host exposes one", () => {
    const seen: Array<{ timeOfDay: string; hour: number }> = []
    const registry = new Map<string, unknown>()
    const scene = {
      applyWorldTint: (tint: { timeOfDay: string; hour: number }) => {
        seen.push({ timeOfDay: tint.timeOfDay, hour: tint.hour })
      },
      registry: {
        set: (key: string, value: unknown) => registry.set(key, value),
        get: (key: string) => registry.get(key),
      },
    }
    expect(findWorldTintHook(scene)).toBeTypeOf("function")
    const living = startLivingWorld(scene)
    expect(registry.get("timeOfDay")).toBe("afternoon")
    expect(seen[0]?.timeOfDay).toBe("afternoon")
    living.update(WORLD_DAY_LENGTH_MS / 4)
    expect(living.clock().timeOfDay).toBe("night")
    expect(registry.get("timeOfDay")).toBe("night")
    expect(worldTintFor("night", 22).alpha).toBeGreaterThan(worldTintFor("afternoon", 14).alpha)
    living.destroy()
  })
})

describe("world region Codex hooks", () => {
  it("forwards item, save, and encounter requests only after Codex registers handlers", () => {
    expect(requestWorldItemPickup("moonwell-charm", "whisperwood")).toBe(false)
    expect(readWorldRegionSave()).toBeNull()
    expect(
      requestWorldEncounter({
        id: "ww-1",
        regionId: "whisperwood",
        kind: "encounter",
        seed: 3,
        tileX: 40,
        tileY: 39,
      }),
    ).toBe(false)

    const pickups: string[] = []
    let saved: { regionId: string } | null = null
    const encounters: string[] = []
    registerWorldRegionHooks({
      items: { requestPickup: (itemId) => pickups.push(itemId) },
      save: {
        readRegionState: () =>
          saved
            ? { regionId: saved.regionId, tileX: 1, tileY: 2, hour: 14, seed: 1 }
            : null,
        writeRegionState: (state) => {
          saved = { regionId: state.regionId }
        },
      },
      combat: { requestEncounter: (encounter) => encounters.push(encounter.id) },
    })

    expect(requestWorldItemPickup("moonwell-charm", "whisperwood")).toBe(true)
    expect(writeWorldRegionSave({ regionId: "whisperwood", tileX: 48, tileY: 26, hour: 18, seed: 9 })).toBe(true)
    expect(readWorldRegionSave()?.regionId).toBe("whisperwood")
    expect(
      requestWorldEncounter({
        id: "ww-1",
        regionId: "whisperwood",
        kind: "merchant",
        seed: 3,
        tileX: 40,
        tileY: 39,
      }),
    ).toBe(true)
    expect(pickups).toEqual(["moonwell-charm"])
    expect(encounters).toEqual(["ww-1"])
  })
})

describe("world region engine boundary", () => {
  it("keeps region rules free of Phaser imports", () => {
    const dir = join(process.cwd(), "lib/world2d/regions")
    for (const file of readdirSync(dir)) {
      if (!file.endsWith(".ts")) continue
      const source = readFileSync(join(dir, file), "utf8")
      expect(source, file).not.toMatch(/from ["']phaser["']/)
    }
    const ambientDir = join(process.cwd(), "lib/world2d/ambient")
    for (const file of ["clock.ts", "tint.ts", "living.ts", "weather.ts", "wildlife.ts"]) {
      const source = readFileSync(join(ambientDir, file), "utf8")
      expect(source, file).not.toMatch(/from ["']phaser["']/)
    }
  })

  it("fades through the thin camera adapter without importing Phaser", async () => {
    const events: string[] = []
    const adapter = createPhaserFadeAdapter({
      cameras: {
        main: {
          fadeOut: () => events.push("out"),
          fadeIn: () => events.push("in"),
          once: (_event: string, fn: () => void) => fn(),
        },
      },
    })
    await adapter.fadeOut(10)
    await adapter.fadeIn(10)
    expect(events).toEqual(["out", "in"])
  })
})

describe("living world weather, wildlife, and events", () => {
  it("returns the same weather for the same region, hour, and seed", () => {
    const first = weatherFor("whisperwood", 6, 11, "dawn")
    const second = weatherFor("whisperwood", 6, 11, "dawn")
    expect(first).toEqual(second)
    expect(worldRegionVisual("harbor_estuary")?.fogBias).toBeGreaterThan(worldRegionVisual("rivervale")!.fogBias)
    const living = startLivingWorld({ regionId: "harbor_estuary" }, 4)
    expect(living.weather().regionId).toBe("harbor_estuary")
    living.destroy()
  })

  it("places wildlife only on walkable tiles and changes kinds after dusk", () => {
    const walkable = [
      { tileX: 4, tileY: 4 },
      { tileX: 8, tileY: 6 },
      { tileX: 12, tileY: 9 },
      { tileX: 16, tileY: 11 },
    ]
    const day = wildlifeFor("rivervale", "afternoon", 5, walkable, 4)
    const night = wildlifeFor("saltcrypt", "night", 5, walkable, 4)
    expect(day.length).toBeGreaterThan(0)
    for (const actor of day) {
      expect(walkable.some((tile) => tile.tileX === actor.tileX && tile.tileY === actor.tileY)).toBe(true)
    }
    expect(night.every((actor) => actor.kind === "bat")).toBe(true)
    expect(wildlifeFor("rivervale", "afternoon", 5, walkable, 4)).toEqual(day)
  })

  it("rolls the same encounter or weather shift for the same seed and hour", () => {
    const first = rollWorldEvent({ regionId: "whisperwood", seed: 9, hour: 18, tileX: 40, tileY: 26 })
    const second = rollWorldEvent({ regionId: "whisperwood", seed: 9, hour: 18, tileX: 40, tileY: 26 })
    expect(first).toEqual(second)
    const seen = new Set<string>()
    for (let hour = 0; hour < 48; hour++) {
      const roll = rollWorldEvent({ regionId: "harbor_estuary", seed: 3, hour, tileX: 20, tileY: 16 })
      if (roll.event) seen.add(roll.event.kind)
      if (roll.weatherShift) seen.add(roll.weatherShift)
    }
    expect(seen.size).toBeGreaterThan(0)
  })
})
