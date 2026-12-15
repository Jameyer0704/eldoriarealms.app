import { expect, it } from "vitest"
import { tideRoll } from "@/lib/game/tide-roll"

it.each([
  [3, 10, 55],
  [4, 9, 60],
  [5, 8, 65],
  [6, 7, 70],
  [7, 6, 75],
])("matches the preview to all twenty faces with bonus %i", (bonus, minimum, chance) => {
  const preview = tideRoll(bonus)
  expect(preview.result).toBeUndefined()
  expect(preview.odds).toBe(`Roll ${minimum} or higher · ${chance}% chance`)
  const results = Array.from({ length: 20 }, (_, i) => tideRoll(bonus, i + 1))
  expect(results.filter((r) => r.success).length * 5).toBe(chance)
  expect(results[minimum - 2].result).toContain("Miss · You rolled")
  expect(results[minimum - 1].result).toContain("Success · You rolled")
  expect(results[minimum - 1].total).toBe(13)
})
