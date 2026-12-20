import { statSync } from "node:fs"
import { join } from "node:path"
import sharp from "sharp"
import { describe, expect, it } from "vitest"
import { GET, generateStaticParams } from "@/app/images/regions/[region]/route"
import { localMapPaintings, type MapArea } from "@/lib/game/world-canvas"

const areas = Object.keys(localMapPaintings) as MapArea[]

function request(region: string) {
  return GET(new Request(`http://localhost/images/regions/${region}`), { params: Promise.resolve({ region }) })
}

describe("regional map art", () => {
  it("prerenders a bounded set of tiles and rejects unknown artwork", async () => {
    expect(generateStaticParams()).toEqual([
      ...areas.map((area) => ({ region: `${area}.webp` })),
      { region: "atlas-mobile.webp" },
    ])
    expect((await request("unknown.webp")).status).toBe(404)
  })

  it("keeps the entire atlas at phone resolution for animated crossings", async () => {
    const response = await request("atlas-mobile.webp")
    expect(response.headers.get("content-type")).toBe("image/webp")
    const bytes = await response.arrayBuffer()
    const full = join(process.cwd(), "public/images/eldoria-painted-atlas.webp")
    expect(bytes.byteLength).toBeLessThan(statSync(full).size / 2)
    expect(await sharp(bytes).metadata()).toMatchObject({ width: 768, height: 512 })
  })

  it.each(areas)("keeps the correct %s quadrant without downloading the whole sheet", async (area) => {
    const { src, column, row } = localMapPaintings[area]
    const sheet = join(process.cwd(), "public", src)
    const response = await request(`${area}.webp`)
    expect(response.headers.get("content-type")).toBe("image/webp")
    const bytes = await response.arrayBuffer()
    expect(bytes.byteLength).toBeLessThan(statSync(sheet).size / 2)
    const tile = sharp(bytes)
    expect(await tile.metadata()).toMatchObject({ width: 768, height: 512 })
    const expected = await sharp(sheet)
      .extract({ left: column * 768, top: row * 512, width: 768, height: 512 })
      .raw().toBuffer()
    const actual = await tile.raw().toBuffer()
    const error = actual.reduce((sum, value, i) => sum + Math.abs(expected[i]! - value), 0)
    expect(error / actual.length).toBeLessThan(3)
  })
})
