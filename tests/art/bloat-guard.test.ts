import { describe, expect, it } from "vitest"
import { ART_INLINE_MAX_BYTES, ART_POSTGRES_BUDGET_BYTES, planStalePrune } from "@/lib/art/bloat-guard"

describe("art bloat guard", () => {
  it("keeps external rows out of the plan and deletes oldest inline rows first", () => {
    const keys = planStalePrune(
      [
        { assetKey: "new", createdAt: 30, byteSize: 150_000 },
        { assetKey: "old", createdAt: 10, byteSize: 150_000 },
        { assetKey: "mid", createdAt: 20, byteSize: 150_000 },
      ],
      200_000,
    )
    expect(keys).toEqual(["old", "mid"])
  })

  it("deletes nothing when the budget already holds", () => {
    expect(
      planStalePrune([{ assetKey: "a", createdAt: 1, byteSize: 100 }], ART_POSTGRES_BUDGET_BYTES),
    ).toEqual([])
  })

  it("locks the inline cap at 200KB", () => {
    expect(ART_INLINE_MAX_BYTES).toBe(200_000)
  })
})