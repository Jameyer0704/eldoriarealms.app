import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import sharp from "sharp"
import {
  resolveEmbeddedTilesetFrame,
  type TiledMapJson,
} from "@/lib/world2d/player/map-contract"

const host = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

function loadMap(file: string): TiledMapJson {
  return JSON.parse(
    readFileSync(path.join(process.cwd(), "public/world/maps", file), "utf8"),
  ) as TiledMapJson
}

function publicImage(image: string | undefined): string {
  if (!image) throw new Error("tileset_image_missing")
  return path.join(process.cwd(), "public", image.replace(/^\//, ""))
}

async function rawCrop(
  file: string,
  left: number,
  top: number,
  width: number,
  height: number,
): Promise<Buffer> {
  return sharp(file).extract({ left, top, width, height }).ensureAlpha().raw().toBuffer()
}

function meanRgb(raw: Buffer): { r: number; g: number; b: number } {
  let r = 0
  let g = 0
  let b = 0
  const pixels = raw.length / 4
  for (let i = 0; i < raw.length; i += 4) {
    r += raw[i] ?? 0
    g += raw[i + 1] ?? 0
    b += raw[i + 2] ?? 0
  }
  return { r: r / pixels, g: g / pixels, b: b / pixels }
}

function mse(a: Buffer, b: Buffer): number {
  const n = Math.min(a.length, b.length)
  let sum = 0
  let count = 0
  for (let i = 0; i < n; i += 4) {
    sum += ((a[i] ?? 0) - (b[i] ?? 0)) ** 2
    sum += ((a[i + 1] ?? 0) - (b[i + 1] ?? 0)) ** 2
    sum += ((a[i + 2] ?? 0) - (b[i + 2] ?? 0)) ** 2
    count++
  }
  return sum / count
}

describe("Lyra embedded tileset frames", () => {
  const harbor = loadMap("harbor_estuary.tmj")

  it("maps Harbor spawn cobble GID 34 onto terrain frame 33 at 64px", () => {
    const ground = harbor.layers.find((layer) => layer.name === "ground")
    expect(ground?.data?.[28 * harbor.width + 45]).toBe(34)
    expect(resolveEmbeddedTilesetFrame(harbor, 34)).toEqual({
      tileset: "terrain",
      image: "/world/tilesets/v1.4/rivervale-harbor/terrain.png",
      firstgid: 1,
      frame: 33,
      x: 64,
      y: 256,
      width: 64,
      height: 64,
    })
  })

  it("maps water, shore, and interior GIDs through each tileset firstgid", () => {
    expect(resolveEmbeddedTilesetFrame(harbor, 41)).toMatchObject({
      tileset: "water",
      firstgid: 41,
      frame: 0,
      width: 64,
      height: 64,
    })
    expect(resolveEmbeddedTilesetFrame(harbor, 289)).toMatchObject({
      tileset: "shore-v1.5-1",
      firstgid: 289,
      frame: 0,
      x: 0,
      y: 0,
      width: 64,
    })
    expect(resolveEmbeddedTilesetFrame(harbor, 548)).toMatchObject({
      tileset: "shore-v1.5-5",
      firstgid: 545,
      frame: 3,
      width: 64,
    })
    const lantern = loadMap("lantern_lark.tmj")
    expect(resolveEmbeddedTilesetFrame(lantern, 133)).toMatchObject({
      tileset: "interiors",
      firstgid: 133,
      frame: 0,
      width: 64,
      height: 64,
    })
  })

  it("paints Harbor spawn cobble from the 64px terrain frame, not a 32px slice", async () => {
    const frame = resolveEmbeddedTilesetFrame(harbor, 34)
    expect(frame).toBeTruthy()
    const image = publicImage(frame!.image)
    const cobble = await rawCrop(image, frame!.x, frame!.y, frame!.width, frame!.height)
    const grass = await rawCrop(image, 0, 0, 64, 64)
    const wrong32 = await rawCrop(image, (33 % 16) * 32, Math.floor(33 / 16) * 32, 32, 32)
    const cobbleMean = meanRgb(cobble)
    const grassMean = meanRgb(grass)

    expect(frame!.width).toBe(64)
    expect(cobbleMean.g - cobbleMean.r).toBeLessThan(8)
    expect(grassMean.g - grassMean.r).toBeGreaterThan(20)
    expect(mse(cobble, grass)).toBeGreaterThan(1500)
    expect(mse(await sharp(cobble, { raw: { width: 64, height: 64, channels: 4 } }).resize(32, 32).raw().toBuffer(), wrong32)).toBeGreaterThan(400)
  })

  it("resolves every used Harbor and Rivervale GID inside its tileset", () => {
    for (const file of ["harbor_estuary.tmj", "rivervale.tmj", "lantern_lark.tmj", "tarnished_flagon.tmj"]) {
      const map = loadMap(file)
      const used = new Set(map.layers.flatMap((layer) => layer.data ?? []).filter(Boolean))
      for (const gid of used) {
        const frame = resolveEmbeddedTilesetFrame(map, gid)
        expect(frame, `${file} gid ${gid}`).toBeTruthy()
        const tileset = map.tilesets.find((entry) => entry.name === frame!.tileset)
        expect(tileset, `${file} ${frame!.tileset}`).toBeTruthy()
        expect(frame!.frame).toBeGreaterThanOrEqual(0)
        expect(frame!.frame).toBeLessThan(tileset!.tilecount ?? 0)
        expect(frame!.width).toBe(64)
        expect(frame!.height).toBe(64)
      }
    }
  })

  it("loads Lyra embedded tileset images and slices y-sort frames from firstgid", () => {
    expect(host).toContain("deps.mapJson.tilesets")
    expect(host).toContain("tilesetImageUrl(tileset.image, tileset.name)")
    expect(host).toContain("map.addTilesetImage(ts.name, ts.name")
    expect(host).toContain("resolveEmbeddedTilesetFrame")
    expect(host).not.toContain("manifestTilesetEntries")
  })
})
