import { describe, expect, it } from "vitest"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"

describe("resolveExploreBoardLocationId", () => {
  it("prefers world.currentLocationId over player row location", () => {
    const id = resolveExploreBoardLocationId(
      {
        world: { currentLocationId: "loc_salt_archive" },
        scene: { where: "Tide Observatory" },
      },
      "Tide Observatory",
    )
    expect(id).toBe("loc_salt_archive")
  })

  it("falls back to scene.where then player location", () => {
    expect(
      resolveExploreBoardLocationId({ scene: { where: "Salt Archive" } }, "Tide Observatory"),
    ).toBe("loc_salt_archive")
    expect(resolveExploreBoardLocationId(null, "Harbor Docks")).toBe("loc_harbor_docks")
  })
})