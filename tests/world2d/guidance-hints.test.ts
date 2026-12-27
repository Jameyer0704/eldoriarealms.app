import { describe, expect, it } from "vitest"
import { extraHintLine, hintIntervalMs, shouldRepeatHint } from "@/lib/world2d/tutorial"
import { scaleEnemyAc, scaleIncomingDamage } from "@/lib/game/difficulty"

describe("guidance changes hints, not combat math", () => {
  it("spaces hints by Story / Balanced / Tactical", () => {
    expect(hintIntervalMs("story")).toBeLessThan(hintIntervalMs("balanced"))
    expect(hintIntervalMs("balanced")).toBeLessThan(hintIntervalMs("tactical"))
    expect(extraHintLine("story", "learn_move")).toMatch(/WASD/)
    expect(extraHintLine("tactical", "learn_move")).toBeNull()
    expect(shouldRepeatHint("tactical", 1)).toBe(false)
    expect(shouldRepeatHint("story", 8)).toBe(true)
  })

  it("does not import or wrap combat difficulty scalers", () => {
    expect(scaleIncomingDamage("story", 10)).toBe(5)
    expect(scaleEnemyAc("hard", 12)).toBe(14)
  })
})
