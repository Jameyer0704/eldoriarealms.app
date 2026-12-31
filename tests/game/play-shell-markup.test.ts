import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play shell batch 1", () => {
  it("mounts the Scene Stage shell instead of the Phaser world slot", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/<GameShell/)
    expect(board).toMatch(/<StageSlot/)
    expect(board).not.toMatch(/WorldView2D/)
    expect(board).not.toMatch(/PlayWorldStage/)
    const slot = read("components/play/stage-slot.tsx")
    expect(slot).toMatch(/world3d\/world-canvas/)
    expect(slot).toMatch(/ssr:\s*false/)
    expect(slot).toMatch(/<SceneStage/)
    expect(slot).toMatch(/onInteract/)
    expect(slot).toMatch(/onExit/)
  })

  it("keeps map, inventory, character, journal, and settings drawers on the shell", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/map:/)
    expect(board).toMatch(/inventory:/)
    expect(board).toMatch(/character:/)
    expect(board).toMatch(/journal:/)
    expect(board).toMatch(/settings:/)
    expect(board).toMatch(/onTravel=\{\(to\) => playSession\.travelTo\(to, "walk"\)\}/)
    const slot = read("components/play/map-drawer-slot.tsx")
    expect(slot).toMatch(/MapDrawer/)
    expect(slot).toMatch(/buildMapDrawerModel/)
    expect(slot).toMatch(/onTravel=\{onTravel\}/)
    expect(slot).not.toMatch(/RegionMapView/)
  })
})
