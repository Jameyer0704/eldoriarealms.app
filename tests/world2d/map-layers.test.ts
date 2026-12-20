import { describe, expect, it } from "vitest"
import { readMapContract, type TiledMapJson } from "@/lib/world2d/player/map-contract"

function tileLayer(name: string, data: number[] = [1, 1, 1, 1]) {
  return { name, type: "tilelayer", width: 2, height: 2, data }
}

describe("world2d map layer painting", () => {
  it("paints every tile layer from a contract map except collision", () => {
    const json: TiledMapJson = {
      width: 2,
      height: 2,
      tilewidth: 64,
      tileheight: 64,
      tilesets: [],
      layers: [
        tileLayer("ground"),
        tileLayer("decor"),
        tileLayer("foam"),
        tileLayer("collision", [0, 7, 0, 0]),
        tileLayer("above"),
        { name: "objects", type: "objectgroup", objects: [] },
      ],
    }
    const contract = readMapContract(json)
    expect(contract.visualLayers.map((layer) => layer.name)).toEqual([
      "ground",
      "decor",
      "foam",
      "above",
    ])
    expect(contract.visualLayers.find((layer) => layer.name === "above")?.band).toBe("above")
    expect(contract.visualLayers.some((layer) => layer.name === "collision")).toBe(false)
    expect(contract.hasContractCollision).toBe(true)
    expect(contract.collision?.walkable[0]![1]).toBe(false)
  })

  it("draws above-player over the player and keeps legacy tile layers visible", () => {
    const contract = readMapContract({
      width: 2,
      height: 2,
      tilewidth: 64,
      tileheight: 64,
      tilesets: [],
      layers: [
        tileLayer("ground"),
        tileLayer("water_and_edges"),
        tileLayer("buildings"),
        tileLayer("shadows_and_decals"),
        tileLayer("props"),
        tileLayer("decals"),
        tileLayer("roof_and_light_overlays"),
        tileLayer("above-player"),
      ],
    })
    expect(contract.visualLayers.map((layer) => layer.name)).toEqual([
      "ground",
      "water_and_edges",
      "buildings",
      "shadows_and_decals",
      "props",
      "decals",
      "roof_and_light_overlays",
      "above-player",
    ])
    expect(contract.visualLayers.filter((layer) => layer.band === "above").map((layer) => layer.name)).toEqual([
      "roof_and_light_overlays",
      "above-player",
    ])
  })
})
