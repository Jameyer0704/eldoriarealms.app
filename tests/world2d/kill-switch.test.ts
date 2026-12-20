import { describe, expect, it } from "vitest"
import { isWorld2dEnabled } from "@/lib/world2d/kill-switch"

describe("world2d kill switch", () => {
  it("defaults off when env is unset", () => {
    expect(isWorld2dEnabled({ envFlag: undefined })).toBe(false)
    expect(isWorld2dEnabled({ envFlag: "" })).toBe(false)
    expect(isWorld2dEnabled({ envFlag: "1" })).toBe(true)
    expect(isWorld2dEnabled({ envFlag: undefined, worldQuery: "2d" })).toBe(true)
  })

  it("respects NEXT_PUBLIC_WORLD2D off values", () => {
    expect(isWorld2dEnabled({ envFlag: "0" })).toBe(false)
    expect(isWorld2dEnabled({ envFlag: "false" })).toBe(false)
    expect(isWorld2dEnabled({ envFlag: "off" })).toBe(false)
  })

  it("forces classic board via ?world=classic", () => {
    expect(isWorld2dEnabled({ envFlag: "1", worldQuery: "classic" })).toBe(false)
    expect(isWorld2dEnabled({ worldQuery: "2d" })).toBe(true)
  })
})