import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

describe("dev world 3d route", () => {
  it("gates the sandbox to non-production and noindexes it", () => {
    const page = readFileSync(join(process.cwd(), "app/dev/world/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
  })

  it("lazy-loads WorldCanvas with ssr disabled", () => {
    const src = readFileSync(join(process.cwd(), "components/world3d/WorldCanvas.tsx"), "utf8")
    expect(src).toMatch(/next\/dynamic/)
    expect(src).toMatch(/ssr:\s*false/)
  })

  it("marks the play-shell canvas ready", () => {
    const src = readFileSync(join(process.cwd(), "components/world3d/world-canvas.tsx"), "utf8")
    expect(src).toMatch(/worldCanvasReady = true/)
    expect(src).toMatch(/WorldCanvas/)
  })

  it("exports the recast pathfinding seam", () => {
    const src = readFileSync(join(process.cwd(), "lib/world3d/core/navmesh.ts"), "utf8")
    expect(src).toMatch(/export async function createNavmesh/)
    expect(src).toMatch(/export function findPath/)
    const pathfinder = readFileSync(join(process.cwd(), "lib/world3d/core/pathfinder.ts"), "utf8")
    expect(pathfinder).toMatch(/export interface Pathfinder/)
  })
})
