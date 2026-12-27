import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  canPersistWorld2dPosition,
  isWorld2dSaveTileInBounds,
  normalizeWorld2dSavePosition,
} from "@/lib/world2d/position"

const action = readFileSync(
  path.join(process.cwd(), "app/actions/world2d-position-actions.ts"),
  "utf8",
)

describe("world2d position save guards", () => {
  it("accepts integer tiles inside the 96x54 map and rejects out-of-bounds saves", () => {
    expect(isWorld2dSaveTileInBounds(0, 0)).toBe(true)
    expect(isWorld2dSaveTileInBounds(95, 53)).toBe(true)
    expect(isWorld2dSaveTileInBounds(96, 0)).toBe(false)
    expect(isWorld2dSaveTileInBounds(0, 54)).toBe(false)
    expect(isWorld2dSaveTileInBounds(-1, 10)).toBe(false)
    expect(isWorld2dSaveTileInBounds(1.5, 10)).toBe(false)
    expect(
      normalizeWorld2dSavePosition({ regionId: "harbor_estuary", tileX: 45, tileY: 29 }),
    ).toEqual({ regionId: "harbor_estuary", tileX: 45, tileY: 29 })
    expect(() =>
      normalizeWorld2dSavePosition({ regionId: "harbor_estuary", tileX: 120, tileY: 29 }),
    ).toThrow(/WORLD2D_POSITION_INVALID/)
  })

  it("allows the session owner or a seated player and rejects strangers", () => {
    expect(
      canPersistWorld2dPosition({
        userId: "owner",
        ownerUserId: "owner",
        isSessionPlayer: false,
      }),
    ).toBe(true)
    expect(
      canPersistWorld2dPosition({
        userId: "guest",
        ownerUserId: "owner",
        isSessionPlayer: true,
      }),
    ).toBe(true)
    expect(
      canPersistWorld2dPosition({
        userId: "stranger",
        ownerUserId: "owner",
        isSessionPlayer: false,
      }),
    ).toBe(false)
    expect(action).toContain("canPersistWorld2dPosition")
    expect(action).toContain("normalizeWorld2dSavePosition")
    expect(action).toContain("owner_user_id")
    expect(action).toContain("world2dPositionStoryMemorySql")
    expect(action).not.toContain("mergeExploreIntoStoryMemory")
  })
})
