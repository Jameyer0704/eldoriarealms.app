import { describe, expect, it } from "vitest"
import {
  chooseWeightedSpawn,
  collectPlayerSpawnCandidates,
  fallbackSpawnTiles,
  isSafePlayerSpawnTile,
  isValidSpawnTile,
  parseSpawnPointsFromMap,
  resolvePlayableSpawn,
  shippedRegionCatalog,
  validSpawnPoints,
  waterMaskFromMap,
  type SpawnMapJson,
} from "@/lib/world2d/spawn"
import { npcTilesFromMap, warpTilesFromMap } from "@/lib/world2d/spawn/exclusions"
import { getOrCreateSessionSpawnSeed, mulberry32 } from "@/lib/world2d/spawn/rng"
import { collisionGridFromLayerData } from "@/lib/world2d/player/collision"

function miniMap(overrides?: Partial<SpawnMapJson>): SpawnMapJson {
  return {
    width: 4,
    height: 4,
    tilewidth: 32,
    layers: [
      {
        name: "ground",
        type: "tilelayer",
        data: [
          1, 1, 1, 1,
          1, 34, 41, 1,
          1, 34, 34, 1,
          1, 1, 1, 1,
        ],
      },
      {
        name: "collision",
        type: "tilelayer",
        data: [
          1, 1, 1, 1,
          1, 0, 1, 1,
          1, 0, 0, 1,
          1, 1, 1, 1,
        ],
      },
      {
        name: "objects",
        type: "objectgroup",
        objects: [
          {
            name: "wall-spawn",
            type: "spawn",
            x: 16,
            y: 16,
            properties: [
              { name: "spawn", value: true },
              { name: "weight", value: 9 },
              { name: "region", value: "rivervale" },
            ],
          },
          {
            name: "water-spawn",
            x: 80,
            y: 48,
            properties: [
              { name: "spawn", value: true },
              { name: "weight", value: 5 },
              { name: "region", value: "rivervale" },
            ],
          },
          {
            name: "safe-a",
            type: "spawn",
            x: 48,
            y: 48,
            properties: [
              { name: "spawnKey", value: "default" },
              { name: "weight", value: 1 },
              { name: "region", value: "rivervale" },
            ],
          },
          {
            name: "safe-b",
            type: "spawn",
            x: 80,
            y: 80,
            properties: [
              { name: "spawn", value: true },
              { name: "weight", value: 3 },
              { name: "region", value: "rivervale" },
            ],
          },
        ],
      },
    ],
    ...overrides,
  }
}

describe("world2d spawn validity and determinism", () => {
  it("reads spawn:true plus weight and region from object layers", () => {
    const points = parseSpawnPointsFromMap(miniMap(), "rivervale")
    expect(points.find((point) => point.id === "safe-b")).toMatchObject({
      regionId: "rivervale",
      weight: 3,
      tileX: 2,
      tileY: 2,
    })
  })

  it("rejects wall and water tiles", () => {
    const map = miniMap()
    const collision = collisionGridFromLayerData(map.layers[1]!.data!, 4, 4)
    const water = waterMaskFromMap(map)
    expect(isValidSpawnTile(collision, 0, 0, water)).toBe(false)
    expect(isValidSpawnTile(collision, 2, 1, water)).toBe(false)
    expect(isValidSpawnTile(collision, 1, 1, water)).toBe(true)
  })

  it("picks the same weighted spawn for the same session seed", () => {
    const map = miniMap()
    const catalog = {
      regionId: "rivervale",
      map,
      collision: collisionGridFromLayerData(map.layers[1]!.data!, 4, 4),
      water: waterMaskFromMap(map),
    }
    const first = resolvePlayableSpawn({
      sessionId: "session-a",
      regionId: "rivervale",
      catalogs: [catalog],
      seed: 42,
    })
    const second = resolvePlayableSpawn({
      sessionId: "session-a",
      regionId: "rivervale",
      catalogs: [catalog],
      seed: 42,
    })
    expect(first).toEqual(second)
    expect(isValidSpawnTile(catalog.collision, first.tileX, first.tileY, catalog.water)).toBe(true)
  })

  it("falls back when every authored point is invalid", () => {
    const map = miniMap()
    map.layers[2]!.objects = [
      {
        name: "blocked",
        type: "spawn",
        x: 16,
        y: 16,
        properties: [{ name: "spawn", value: true }],
      },
    ]
    const catalog = {
      regionId: "rivervale" as const,
      map,
      collision: collisionGridFromLayerData(map.layers[1]!.data!, 4, 4),
      water: waterMaskFromMap(map),
    }
    const spawn = resolvePlayableSpawn({
      sessionId: "fallback",
      regionId: "rivervale",
      catalogs: [catalog],
      seed: 1,
    })
    expect(isValidSpawnTile(catalog.collision, spawn.tileX, spawn.tileY, catalog.water)).toBe(true)
  })

  it("keeps a valid persisted tile and stores a session seed", () => {
    const store = new Map<string, string>()
    const seed = getOrCreateSessionSpawnSeed("sess-1", {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value)
      },
    })
    expect(getOrCreateSessionSpawnSeed("sess-1", {
      getItem: (key) => store.get(key) ?? null,
      setItem: (key, value) => {
        store.set(key, value)
      },
    })).toBe(seed)

    const catalog = shippedRegionCatalog("rivervale")
    const persisted = resolvePlayableSpawn({
      sessionId: "sess-1",
      regionId: "rivervale",
      persisted: { regionId: "rivervale", tileX: 48, tileY: 28, facing: "left" },
    })
    expect(persisted).toMatchObject({ tileX: 48, tileY: 28, facing: "left" })
    expect(validSpawnPoints(parseSpawnPointsFromMap(catalog.map, "rivervale"), catalog).length).toBeGreaterThan(0)
    expect(fallbackSpawnTiles("rivervale")).toEqual({ tileX: 48, tileY: 28 })
    expect(chooseWeightedSpawn([], mulberry32(1))).toBeNull()
  })

  it("keeps every shipped Rivervale and Harbor spawn on a walkable non-water tile", () => {
    for (const regionId of ["rivervale", "harbor_estuary"] as const) {
      const catalog = shippedRegionCatalog(regionId)
      const points = parseSpawnPointsFromMap(catalog.map, regionId)
      expect(points.length).toBeGreaterThan(0)
      for (const point of validSpawnPoints(points, catalog)) {
        expect(isValidSpawnTile(catalog.collision, point.tileX, point.tileY, catalog.water)).toBe(true)
      }
      const picked = resolvePlayableSpawn({
        sessionId: `shipped-${regionId}`,
        regionId,
        seed: 7,
      })
      expect(isValidSpawnTile(catalog.collision, picked.tileX, picked.tileY, catalog.water)).toBe(true)
    }
  })

  it("never places a new-game spawn on or next to an NPC", () => {
    for (const regionId of ["rivervale", "harbor_estuary"] as const) {
      const catalog = shippedRegionCatalog(regionId)
      const npcs = npcTilesFromMap(catalog.map)
      expect(npcs.length).toBeGreaterThan(0)
      for (let seed = 1; seed <= 24; seed++) {
        const picked = resolvePlayableSpawn({
          sessionId: `npc-clear-${regionId}-${seed}`,
          regionId,
          seed,
        })
        expect(isSafePlayerSpawnTile(catalog, picked.tileX, picked.tileY)).toBe(true)
        for (const npc of npcs) {
          const dist = Math.max(Math.abs(picked.tileX - npc.tileX), Math.abs(picked.tileY - npc.tileY))
          expect(dist).toBeGreaterThan(1)
        }
      }
    }
  })

  it("never places a new-game spawn on or next to an encounter trigger tile", () => {
    const thug = { tileX: 34, tileY: 31 }
    for (let seed = 1; seed <= 24; seed++) {
      const picked = resolvePlayableSpawn({
        sessionId: `thug-clear-${seed}`,
        regionId: "harbor_estuary",
        seed,
        exclusionTiles: [thug],
      })
      const dist = Math.max(Math.abs(picked.tileX - thug.tileX), Math.abs(picked.tileY - thug.tileY))
      expect(dist).toBeGreaterThan(1)
      expect(isSafePlayerSpawnTile(shippedRegionCatalog("harbor_estuary", [thug]), picked.tileX, picked.tileY)).toBe(
        true,
      )
    }
  })

  it("keeps persisted and travel spawns at least one tile clear of every NPC", () => {
    for (const regionId of ["rivervale", "harbor_estuary"] as const) {
      const catalog = shippedRegionCatalog(regionId)
      const npcs = npcTilesFromMap(catalog.map)
      const assertClear = (tileX: number, tileY: number, label: string) => {
        for (const npc of npcs) {
          const dist = Math.max(Math.abs(tileX - npc.tileX), Math.abs(tileY - npc.tileY))
          expect(dist, `${label} vs ${npc.tileX},${npc.tileY}`).toBeGreaterThan(1)
        }
      }

      for (const npc of npcs) {
        const onNpc = resolvePlayableSpawn({
          sessionId: `persist-on-${regionId}-${npc.tileX}-${npc.tileY}`,
          regionId,
          persisted: { regionId, tileX: npc.tileX, tileY: npc.tileY, facing: "down" },
          seed: 2,
        })
        assertClear(onNpc.tileX, onNpc.tileY, `persisted-on ${regionId}`)

        const beside = resolvePlayableSpawn({
          sessionId: `persist-beside-${regionId}-${npc.tileX}-${npc.tileY}`,
          regionId,
          persisted: { regionId, tileX: npc.tileX - 1, tileY: npc.tileY, facing: "down" },
          seed: 2,
        })
        assertClear(beside.tileX, beside.tileY, `persisted-beside ${regionId}`)
      }
    }

    const arrivals = [
      { regionId: "rivervale" as const, spawnKey: "from:loc-harbor-docks" },
      { regionId: "harbor_estuary" as const, spawnKey: "from:loc-rivervale" },
    ]
    for (const arrival of arrivals) {
      const catalog = shippedRegionCatalog(arrival.regionId)
      const picked = resolvePlayableSpawn({
        sessionId: `travel-npc-${arrival.regionId}`,
        regionId: arrival.regionId,
        persisted: null,
        spawnKey: arrival.spawnKey,
        seed: 7,
      })
      for (const npc of npcTilesFromMap(catalog.map)) {
        const dist = Math.max(Math.abs(picked.tileX - npc.tileX), Math.abs(picked.tileY - npc.tileY))
        expect(dist).toBeGreaterThan(1)
      }
    }
  })

  it("lands Harbor and Rivervale travel arrivals outside the return warp", () => {
    const arrivals = [
      { regionId: "rivervale" as const, spawnKey: "from:loc-harbor-docks" },
      { regionId: "harbor_estuary" as const, spawnKey: "from:loc-rivervale" },
    ]
    for (const arrival of arrivals) {
      const catalog = shippedRegionCatalog(arrival.regionId)
      const warps = warpTilesFromMap(catalog.map)
      const picked = resolvePlayableSpawn({
        sessionId: `travel-${arrival.regionId}`,
        regionId: arrival.regionId,
        persisted: null,
        spawnKey: arrival.spawnKey,
        seed: 7,
      })
      expect(isValidSpawnTile(catalog.collision, picked.tileX, picked.tileY, catalog.water)).toBe(true)
      for (const warp of warps) {
        const dist = Math.max(Math.abs(picked.tileX - warp.tileX), Math.abs(picked.tileY - warp.tileY))
        expect(dist).toBeGreaterThanOrEqual(2)
      }
    }
  })

  it("keeps random new-game spawn independent of travel arrival nudges", () => {
    const first = resolvePlayableSpawn({
      sessionId: "random-still-seeded",
      regionId: "rivervale",
      seed: 7,
    })
    const second = resolvePlayableSpawn({
      sessionId: "random-still-seeded",
      regionId: "rivervale",
      seed: 7,
    })
    expect(first).toEqual(second)
    expect(first.tileX === 48 && first.tileY === 32).toBe(false)
  })

  it("changes the start tile across seeds instead of pinning one authored point", () => {
    const tiles = new Set<string>()
    for (let seed = 1; seed <= 16; seed++) {
      const picked = resolvePlayableSpawn({
        sessionId: `vary-${seed}`,
        regionId: "rivervale",
        seed,
      })
      tiles.add(`${picked.tileX},${picked.tileY}`)
    }
    expect(collectPlayerSpawnCandidates(shippedRegionCatalog("rivervale")).length).toBeGreaterThan(2)
    expect(tiles.size).toBeGreaterThan(1)
  })
})
