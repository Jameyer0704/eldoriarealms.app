// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { createElement } from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it, vi } from "vitest"
import { ExplorePlate } from "@/components/explore/explore-plate"
import { ExploreNpcActor } from "@/components/explore/explore-npc-actor"
import { ExploreStage } from "@/components/explore/explore-stage"
import { useExploreLayerMobile } from "@/hooks/useExploreLayerMobile"
import { loadAuthoredLocations } from "@/lib/content/authored"
import { loadAllExploreScenes } from "@/lib/game/explore/load-scenes"
import type { ExploreScene } from "@/lib/game/explore/schema"

vi.mock("@/hooks/useExploreLayerMobile", () => ({ useExploreLayerMobile: vi.fn() }))

const locations = loadAuthoredLocations()
const { byLocationId } = loadAllExploreScenes({ locations })
const docks = byLocationId.get("loc-harbor-docks")!

function render(scene: ExploreScene, timeOfDay: string, mobile = false) {
  vi.mocked(useExploreLayerMobile).mockReturnValue(mobile)
  const plate = document.createElement("template")
  plate.innerHTML = renderToStaticMarkup(createElement(ExplorePlate, { scene, timeOfDay }))
  return Object.fromEntries(
    Array.from(plate.content.querySelectorAll("[data-layer] img"), (img) => [
      img.parentElement!.getAttribute("data-layer")!,
      img.getAttribute("src")!,
    ]),
  )
}

describe("Explore location artwork", () => {
  it.each([
    ["miri-lark", "npc-miri-sheet.webp"],
    ["nerissa-tide", "npc-nerissa-solis-sheet.webp"],
  ])("renders the existing sheet for every %s spawn", (npcId, file) => {
    const src = "/images/eldoria/cartoon/explore/sprites/" + file
    const spawns = [...byLocationId.values()]
      .flatMap((s) => s.npcSpawns)
      .filter((s) => s.npcId === npcId)
    expect(spawns.length).toBeGreaterThan(0)
    for (const spawn of spawns) {
      const image = renderToStaticMarkup(
        createElement(ExploreNpcActor, { npcId: spawn.npcId, ...spawn.at }),
      )
      expect(image).toContain(src)
    }
    expect(readFileSync(path.join(process.cwd(), "public", src)).toString("ascii", 8, 12)).toBe(
      "WEBP",
    )
  })

  it("keeps the Grove actor, schedule and hotspot in sync with the saved bond and Mature Mode", () => {
    const scene = byLocationId.get("loc-moonpetal-grove")!
    const at = (stage: string, timeOfDay: string, allowMature = false, source = scene) =>
      renderToStaticMarkup(
        createElement(ExploreStage, {
          scene: source,
          timeOfDay,
          conditionContext: { allowMature, bondStages: { "ysra-venn": stage } },
        }),
      )
    vi.stubGlobal("matchMedia", () => ({ matches: false }))
    try {
      const actor = "npc-ysra-venn-v2.3-sheet.webp"
      const button = "Ysra Venn, npc"
      const stranger = at("stranger", "night")
      expect(stranger).not.toContain(actor)
      expect(stranger).not.toContain(button)
      const friend = at("friend", "night")
      expect(friend).toContain(actor)
      expect(friend).toContain(button)
      expect(at("friend", "morning")).not.toContain(actor)
      const mature = { ...scene, rating: "mature" as const }
      expect(at("friend", "night", false, mature)).not.toContain(actor)
      expect(at("friend", "night", true, mature)).toContain(actor)
      const spawnOnly = {
        ...scene,
        npcSpawns: scene.npcSpawns.map((s) => ({ ...s, visibleWhen: { flag: "not_present" } })),
      }
      expect(at("friend", "night", false, spawnOnly)).not.toContain(actor)
      expect(at("friend", "night", false, spawnOnly)).not.toContain(button)
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it("prefers an authored timed foreground, even when its name differs from the midground", () => {
    const scene = {
      ...docks,
      layers: { ...docks.layers, foregroundByTime: { day: "scene-festival-fg" } },
    }
    expect(render(scene, "morning").fg).toMatch(/location-festival-day-fg\.webp$/)
    expect(render(scene, "dusk").fg).toMatch(/location-harbor-docks-dusk-fg\.webp$/)
  })

  it.each(["harbor-vaults", "privy-gallery", "privy-vault"])(
    "uses the original %s dungeon images",
    (slug) => {
      const scene = byLocationId.get(`loc-${slug}`)!
      for (const time of ["day", "dusk", "night"]) {
        const bucket = time === "dusk" && slug.startsWith("privy-") ? "night" : time
        const stem = `/images/eldoria/cartoon/explore/dungeons/location-${slug}-${bucket}`
        expect(render(scene, time)).toEqual({ mid: `${stem}-mid.webp`, fg: `${stem}-fg.webp` })
      }
    },
  )

  it("uses the original Lantern & Lark pack for both spellings of the tavern ID", () => {
    const tavern = byLocationId.get("loc-lantern-lark")!
    const alias = { ...tavern, layers: { midground: { day: "location-lantern-lark-day-mid" } } }
    for (const scene of [tavern, alias]) {
      expect(render(scene, "day").mid).toMatch(
        /locations\/layers\/location-lantern-and-lark-day-mid\.webp$/,
      )
    }
  })

  it("falls back to the chosen template for placeholders without requesting a TODO URL", () => {
    const cave = {
      ...docks,
      locationId: "loc-test",
      template: "cave" as const,
      layers: {
        midground: { day: "TODO:location-test-day-mid" },
        foreground: "TODO:location-test-dusk-fg",
      },
    }
    expect(render(cave, "night", true)).toEqual({
      mid: "/images/eldoria/cartoon/explore/templates/scene-template-cave-mid-mobile.webp",
      fg: "/images/eldoria/cartoon/explore/templates/scene-template-cave-fg-mobile.webp",
    })
  })

  it.each([false, true])(
    "renders existing WebPs in every location at every clock time (mobile=%s)",
    (mobile) => {
      const scenes = locations
        .filter((loc) => loc.kind !== "region")
        .map((loc) => {
          expect(byLocationId.has(loc.id), loc.id).toBe(true)
          return byLocationId.get(loc.id)!
        })
      // The standalone Harbor pack uses a different art-key dialect.
      scenes.push(...loadAllExploreScenes().scenes)
      const checked = new Set<string>()
      for (const scene of scenes) {
        for (const time of ["dawn", "morning", "afternoon", "dusk", "night"]) {
          const layers = render(scene, time, mobile)
          const where = `${scene.locationId} at ${time}`
          expect(layers.mid, where).toBeTruthy()
          expect(layers.fg, where).toBeTruthy()
          for (const src of Object.values(layers)) {
            expect(src.endsWith("-mobile.webp"), where).toBe(mobile)
            if (checked.has(src)) continue
            const file = readFileSync(path.join(process.cwd(), "public", src))
            expect(file.toString("ascii", 0, 4), src).toBe("RIFF")
            expect(file.toString("ascii", 8, 12), src).toBe("WEBP")
            checked.add(src)
          }
        }
      }
    },
    20_000,
  )
})
