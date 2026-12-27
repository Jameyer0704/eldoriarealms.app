import { describe, expect, it } from "vitest"
import { createWorld2dPersistClient } from "@/lib/world2d/player/persist"
import type { World2dPersistedPosition } from "@/lib/world2d/types"

describe("world2d persist client", () => {
  it("serializes writes and drops a queued stale tile in favor of the latest", async () => {
    const saved: World2dPersistedPosition[] = []
    let release: (() => void) | undefined
    const client = createWorld2dPersistClient({
      persist: (pos) =>
        new Promise((resolve) => {
          saved.push(pos)
          if (saved.length === 1) {
            release = () => resolve(undefined)
            return
          }
          resolve(undefined)
        }),
    })

    const first = client.save({ regionId: "rivervale", tileX: 48, tileY: 28 })
    const second = client.save({ regionId: "rivervale", tileX: 47, tileY: 28 })
    const third = client.save({ regionId: "rivervale", tileX: 46, tileY: 28 })
    release?.()
    await Promise.all([first, second, third])
    expect(saved.map((pos) => pos.tileX)).toEqual([48, 46])
  })
})
