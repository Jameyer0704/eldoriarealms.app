import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("map legend", () => {
  it("lives in its own component and explains ? markers plus travel actions", () => {
    const legend = fs.readFileSync("components/explore/map/map-legend.tsx", "utf8")
    expect(legend).toMatch(/export function MapLegend/)
    expect(legend).toMatch(/\?/)
    expect(legend).toMatch(/Enter/)
    expect(legend).toMatch(/Travel/)
    expect(legend).toMatch(/Go straight there/)
    expect(legend).not.toMatch(/mature|nsfw|21\+/i)

    const map = fs.readFileSync("components/explore/map/region-map-view.tsx", "utf8")
    expect(map).toMatch(/MapLegend/)
  })
})
