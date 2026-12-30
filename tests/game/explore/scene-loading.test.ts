import { existsSync } from "node:fs"
import { join } from "node:path"
import * as React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { ExplorePlate } from "@/components/explore/explore-plate"
import { ExploreSprite, npcSpriteSheet } from "@/components/explore/explore-sprite"
import { SceneStage } from "@/components/scene/scene-stage"
import { requireExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

function markup(element: React.ReactElement) {
  vi.stubGlobal("React", React)
  try {
    return renderToStaticMarkup(element)
  } finally {
    vi.unstubAllGlobals()
  }
}

describe("scene art before hydration", () => {
  it.each(["day", "dusk", "night"])("lets the browser select only the matching %s layers", (timeOfDay) => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    const html = markup(React.createElement(ExplorePlate, { scene, timeOfDay }))
    expect(html).not.toContain('rel="preload"')
    expect(html.match(/<picture\b/g)).toHaveLength(3)
    for (const slot of ["sky", "mid", "fg"]) {
      const stem = `location-harbor-docks-${timeOfDay}-${slot}`
      expect(html).toContain(`${stem}-mobile.webp`)
      expect(html).toContain(`${stem}.webp`)
    }
    expect(html).toContain("(max-width: 767px)")
    expect(html.match(/fetchPriority="high"/gi)).toHaveLength(1)
  })

  it("renders a responsive scene without deriving nonexistent variants for overrides", () => {
    const props = { locationSlug: "harbor-docks", plateVariant: "dusk", ambient: "none" } as const
    const html = markup(React.createElement(SceneStage, props))
    expect(html).toContain("location-harbor-docks-dusk-mobile.webp")
    expect(html).toContain("location-harbor-docks-dusk.webp")
    expect(html).toContain("(max-width: 639px)")
    for (const other of [{ layers: { bg: "/custom.webp" } }, { preferMobilePlate: false }]) {
      expect(markup(React.createElement(SceneStage, { ...props, ...other }))).not.toContain("-mobile.webp")
    }
  })

  it("does not invent plate URLs for a narrator-named room", () => {
    const html = markup(React.createElement(SceneStage, {
      locationSlug: "the-drowned-stair", plateVariant: "night",
    }))
    expect(html).not.toContain("<img")
    expect(html).not.toContain("<source")
  })

  it("has a shipped idle and walk frame for every direction and scene actor", () => {
    const scene = requireExploreSceneByLocationId("loc-harbor-docks")
    const sheets = ["avatar-player" as const, ...scene.npcSpawns.map((spawn) => npcSpriteSheet(spawn.npcId))]
    expect(npcSpriteSheet("unpainted")).toBeUndefined()
    for (const sheet of sheets) {
      expect(sheet).toBeDefined()
      for (const facing of ["left", "right", "up", "down"] as const) {
        for (const walking of [false, true]) {
          const html = markup(React.createElement(ExploreSprite, { sheet: sheet!, facing, walking }))
          const src = html.match(/url\(([^)]+)\)/)?.[1]
          expect(src).toContain(walking ? "-walk-" : "-idle-")
          expect(existsSync(join(process.cwd(), "public", src!)), src).toBe(true)
        }
      }
    }
  })
})
