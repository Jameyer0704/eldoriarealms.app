import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("Lyra batch 03 — visual world (rooms & map)", () => {
  it("uses cartoon parallax layers for Harbor Docks per §10.1i", () => {
    const assets = read("components/world/location-assets.ts")
    expect(assets).toMatch(/harbor-docks/)
    expect(assets).toMatch(/exploreLayerSrc/)
    const parallaxCss = read("components/world/location-parallax.module.css")
    expect(parallaxCss).toMatch(/38dvh/)
    expect(parallaxCss).toMatch(/prefers-reduced-motion/)
  })

  it("renders room chips with 44px targets and locked exit copy", () => {
    const chrome = read("components/world/room-chrome.module.css")
    expect(chrome).toMatch(/min-height:\s*44px/)
    expect(chrome).toMatch(/flex-wrap:\s*wrap/)
    const exits = read("components/world/room-exit-chips.tsx")
    expect(exits).toContain("Not yet. Something still bars the way.")
    expect(exits).toMatch(/filter\(\(e\) => !e\.hidden\)/)
    const actions = read("components/world/room-action-chips.tsx")
    expect(actions).toMatch(/slice\(0,\s*32\)/)
  })

  it("cartoon map shell exposes Map toolbar and 44px marker hits", () => {
    const map = read("components/explore/map/region-map-view.tsx")
    expect(map).toMatch(/aria-label="Map"/)
    expect(map).toMatch(/MapNodeMarker/)
    const css = read("components/explore/map/region-map.module.css")
    expect(css).toMatch(/min-width:\s*44px/)
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/markerVisual/)
    expect(css).toMatch(/width:\s*28px/)
    expect(css).toMatch(/prefers-reduced-motion/)
    expect(css).toMatch(/atlas/)
  })

  it("ships location plates under images/eldoria/cartoon/locations", () => {
    const dir = path.join(process.cwd(), "public/images/eldoria/cartoon/locations")
    expect(fs.existsSync(path.join(dir, "location-harbor-docks-day.webp"))).toBe(true)
    expect(fs.existsSync(path.join(dir, "location-moon-garden-night.webp"))).toBe(true)
    const layers = path.join(process.cwd(), "public/images/eldoria/cartoon/locations/layers")
    expect(fs.existsSync(path.join(layers, "location-harbor-docks-dusk-mid.webp"))).toBe(true)
  })

  it("keeps every committed cartoon location webp at or under 250 KB", () => {
    const roots = [
      "public/images/eldoria/cartoon/locations",
      "public/images/eldoria/cartoon/locations/layers",
    ]
    const cap = 250 * 1024
    for (const root of roots) {
      const full = path.join(process.cwd(), root)
      if (!fs.existsSync(full)) continue
      for (const name of fs.readdirSync(full)) {
        if (!name.endsWith(".webp")) continue
        const bytes = fs.statSync(path.join(full, name)).size
        expect(bytes, `${root}/${name}`).toBeLessThanOrEqual(cap)
      }
    }
  })
})