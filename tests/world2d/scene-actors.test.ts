import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { sceneActorFactoryReady } from "@/lib/world2d/player/scene-actors"

const src = readFileSync(
  path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"),
  "utf8",
)

describe("world2d scene actor factory", () => {
  it("refuses NPC sprite creates after Phaser has nulled the scene factory", () => {
    expect(
      sceneActorFactoryReady({
        add: { sprite() {}, displayList: { add() {} } },
        sys: { displayList: { add() {} }, isActive: () => true },
      }),
    ).toBe(true)
    expect(
      sceneActorFactoryReady({
        add: { sprite() {}, displayList: null },
        sys: { displayList: { add() {} }, isActive: () => true },
      }),
    ).toBe(false)
    expect(
      sceneActorFactoryReady({
        add: { sprite() {} },
        sys: { displayList: null, isActive: () => false },
      }),
    ).toBe(false)
    expect(sceneActorFactoryReady({ add: null, sys: null })).toBe(false)
  })

  it("allows NPC sprite creates while Phaser is still inside create()", () => {
    expect(
      sceneActorFactoryReady({
        add: { sprite() {}, displayList: { add() {} } },
        sys: { displayList: { add() {} }, isActive: () => false },
      }),
    ).toBe(true)
  })

  it("guards fallback NPC reconcile during region remount", () => {
    expect(src).toContain("sceneActorFactoryReady")
    expect(src).toContain("reconcileFallbackNpcs")
    expect(src).toMatch(/if \(!sceneActorFactoryReady\(this\)\) return/)
  })
})
