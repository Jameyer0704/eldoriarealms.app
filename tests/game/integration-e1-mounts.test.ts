import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("integration E1 mounts", () => {
  it("world scene uses LocationPlate", () => {
    expect(read("components/game/world-scene.tsx")).toMatch(/LocationPlate/)
  })

  it("narration uses NpcPortrait for speakers", () => {
    expect(read("components/hud/narration-panel.tsx")).toMatch(/NpcPortrait/)
  })

  it("lobby hero uses eldoria title plates", () => {
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/LandingHero/)
    expect(read("components/landing/landing-hero.tsx")).toMatch(/fetchPriority="high"/)
    expect(read("lib/art/eldoria-plates.ts")).toMatch(/hero-eldoria-title/)
  })
})