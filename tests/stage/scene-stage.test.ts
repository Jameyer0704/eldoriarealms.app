import { readFileSync } from "node:fs"
import { join } from "node:path"
import React from "react"
import { renderToStaticMarkup } from "react-dom/server"
import { describe, expect, it } from "vitest"
import { SceneStage } from "@/components/stage/scene-stage"
import { clampStageHotspots } from "@/lib/art/stage-hotspots"

describe("SceneStage", () => {
  it("clamps hotspots to five reachable points", () => {
    const clamped = clampStageHotspots(
      Array.from({ length: 8 }, (_, i) => ({ id: `h${i}`, label: `Spot ${i}` })),
    )
    expect(clamped).toHaveLength(5)
  })

  it("renders plates, speaker, hotspots, and combat without a player sprite", () => {
    const html = renderToStaticMarkup(
      React.createElement(SceneStage, {
        locationId: "loc_harbor_docks",
        timeOfDay: "night",
        weather: "rain",
        speaker: { id: "nerissa-solis", name: "Nerissa Solis", mood: "warm" },
        hotspots: [
          { id: "talk", label: "Nerissa", kind: "npc" },
          { id: "market", label: "Salt Market", kind: "exit" },
          { id: "register", label: "Tide register", kind: "inspect" },
        ],
      }),
    )
    expect(html).toContain('data-testid="scene-stage"')
    expect(html).toContain("/images/eldoria/locations/location-harbor-docks-night.webp")
    expect(html).toContain("/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp")
    expect(html).toContain("Nerissa Solis")
    expect(html).toContain("Salt Market")
    expect(html).not.toMatch(/paper-doll|player-idle|player sprite/i)
    expect(html).not.toContain("/world/sprites/player")

    const combatHtml = renderToStaticMarkup(
      React.createElement(SceneStage, {
        locationId: "loc_harbor_docks",
        timeOfDay: "night",
        combat: { name: "Harbor Warden Korr", enemyId: "korr", hp: 12, maxHp: 40 },
      }),
    )
    expect(combatHtml).toContain('data-testid="stage-combat"')
    expect(combatHtml).toContain("Harbor Warden Korr")
    expect(combatHtml).toContain("/assets/cartoon/bosses/boss-korr-keyart.webp")
  })

  it("falls back an unknown location instead of requesting a missing plate", () => {
    const html = renderToStaticMarkup(
      React.createElement(SceneStage, {
        locationId: "loc_lantern_bridge",
        timeOfDay: "night",
      }),
    )
    expect(html).toContain("/images/eldoria/locations/location-harbor-docks-night.webp")
    expect(html).not.toContain("location-lantern-bridge")
  })

  it("honors reduced motion in CSS", () => {
    const css = readFileSync(join(process.cwd(), "components/stage/scene-stage.module.css"), "utf8")
    expect(css).toMatch(/prefers-reduced-motion:\s*reduce/)
    expect(css).toMatch(/\.banner/)
    expect(css).toMatch(/\.collapsed/)
  })
})
