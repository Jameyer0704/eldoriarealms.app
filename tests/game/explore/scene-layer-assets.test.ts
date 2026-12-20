// @vitest-environment jsdom
import { readFileSync, readdirSync } from "node:fs"
import path from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"

import { ExplorePlate } from "@/components/explore/explore-plate"
import { useExploreLayerMobile } from "@/hooks/useExploreLayerMobile"
import { loadAuthoredLocations } from "@/lib/content/authored"
import { loadAllExploreScenes, loadEmbeddedExploreScenes } from "@/lib/game/explore/load-scenes"
import { exploreLayerSrc, wrenExploreKeyToLayerStem } from "@/lib/game/explore/scene-layer-paths"

vi.mock("@/hooks/useExploreLayerMobile", () => ({ useExploreLayerMobile: vi.fn() }))

const publicDir = path.join(process.cwd(), "public")
const authored = loadEmbeddedExploreScenes(loadAuthoredLocations())
const times = ["day", "dusk", "night"] as const

describe("Explore layer assets", () => {
  it("resolves every authored and standalone image layer to desktop and mobile WebPs", () => {
    const layerFiles = ["locations/layers", "explore/dungeons"].flatMap((dir) =>
      readdirSync(path.join(publicDir, "images/eldoria/cartoon", dir)),
    )
    const urls = new Set<string>()
    for (const { locationId, layers } of [...authored.scenes, ...loadAllExploreScenes().scenes]) {
      // The content guide reserves this pair for locations with no shipped art.
      if (layers.midground.day?.startsWith("TODO:")) {
        const stem = `location-${locationId.replace(/^loc-/, "")}`
        expect(layers, locationId).toEqual({
          midground: { day: `TODO:${stem}-day-mid` },
          foreground: `TODO:${stem}-dusk-fg`,
        })
        const hasArt = layerFiles.some((file) =>
          times.some((time) => file.startsWith(`${stem}-${time}-`)),
        )
        expect(hasArt, `${locationId} has art but uses placeholders`).toBe(false)
        continue
      }

      for (const time of times) {
        const keys = [
          ["sky", layers.background?.[time]],
          ["mid", layers.midground[time]],
          ["mid", layers.mobileMidground?.[time]],
          ["fg", layers.foregroundByTime?.[time]],
          ["fg", layers.foreground],
        ] as const
        for (const [slot, key] of keys) {
          if (key === undefined) continue
          const stem = wrenExploreKeyToLayerStem(key, slot, time)
          for (const mobile of [false, true]) urls.add(exploreLayerSrc(stem, mobile))
        }
      }
    }

    for (const url of urls) {
      const bytes = readFileSync(path.join(publicDir, url))
      expect(bytes.toString("ascii", 0, 4), url).toBe("RIFF")
      expect(bytes.toString("ascii", 8, 12), url).toBe("WEBP")
    }
  })

  it.each(times)("renders the original Lantern & Lark %s background at both sizes", (time) => {
    const scene = authored.byLocationId.get("loc-lantern-lark")
    if (!scene) throw new Error("Missing Lantern & Lark scene")
    for (const mobile of [false, true]) {
      vi.mocked(useExploreLayerMobile).mockReturnValueOnce(mobile)
      const plate = document.createElement("template")
      plate.innerHTML = renderToStaticMarkup(
        createElement(ExplorePlate, { scene, timeOfDay: time }),
      )
      const src = plate.content.querySelector('[data-layer="mid"] img')?.getAttribute("src")
      if (!src) throw new Error(`Missing Lantern & Lark ${time} background`)
      expect(src).toBe(exploreLayerSrc(`location-lantern-lark-${time}-mid`, mobile))
      const original = exploreLayerSrc(`location-lantern-and-lark-${time}-mid`, mobile)
      const rendered = readFileSync(path.join(publicDir, src))
      expect(rendered.equals(readFileSync(path.join(publicDir, original))), src).toBe(true)
    }
  })
})
