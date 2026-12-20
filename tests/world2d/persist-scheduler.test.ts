import { describe, expect, it } from "vitest"
import {
  createWorld2dPersistScheduler,
  WORLD2D_PERSIST_MAX_INTERVAL_MS,
} from "@/lib/world2d/player/persist"
import type { World2dPersistedPosition } from "@/lib/world2d/types"

describe("world2d persist scheduler", () => {
  const start: World2dPersistedPosition = {
    regionId: "harbor_estuary",
    tileX: 45,
    tileY: 29,
    facing: "down",
  }

  it("does not save every walked tile and flushes on stop", () => {
    let t = 0
    const saved: World2dPersistedPosition[] = []
    const scheduler = createWorld2dPersistScheduler({
      now: () => t,
      save: (pos) => saved.push(pos),
    })

    scheduler.note(start, false)
    t = 16
    scheduler.note({ ...start, tileX: 44, facing: "left" }, true)
    t = 32
    scheduler.note({ ...start, tileX: 43, facing: "left" }, true)
    t = 48
    scheduler.note({ ...start, tileX: 42, facing: "left" }, true)
    expect(saved).toHaveLength(0)

    t = 64
    scheduler.note({ ...start, tileX: 42, facing: "left" }, false)
    expect(saved).toEqual([{ ...start, tileX: 42, facing: "left" }])
  })

  it("saves at most every 2s while walking and immediately on transition", () => {
    expect(WORLD2D_PERSIST_MAX_INTERVAL_MS).toBe(2000)
    let t = 1000
    const saved: World2dPersistedPosition[] = []
    const scheduler = createWorld2dPersistScheduler({
      now: () => t,
      save: (pos) => saved.push(pos),
    })

    scheduler.note(start, true)
    t = 1000 + WORLD2D_PERSIST_MAX_INTERVAL_MS - 1
    scheduler.note({ ...start, tileX: 40 }, true)
    expect(saved).toHaveLength(0)

    t = 1000 + WORLD2D_PERSIST_MAX_INTERVAL_MS
    scheduler.note({ ...start, tileX: 39 }, true)
    expect(saved).toHaveLength(1)
    expect(saved[0]?.tileX).toBe(39)

    scheduler.saveNow({
      regionId: "rivervale",
      tileX: 48,
      tileY: 33,
      facing: "down",
    })
    expect(saved).toHaveLength(2)
    expect(saved[1]?.regionId).toBe("rivervale")
    expect(scheduler.saveCount()).toBe(2)
  })
})
