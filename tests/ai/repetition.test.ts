import { describe, expect, it } from "vitest"
import {
  bannedClicheHits,
  consecutiveTurnsTooSimilar,
  narrationLinesRepeated,
} from "@/lib/game/repetition"

describe("anti-repetition", () => {
  it("flags near-duplicate openers on consecutive turns", () => {
    const prev =
      "The lantern light pools on the bar as rain needles the windows. Kael watches the door without seeming to."
  const cur =
      "The lantern light pools on the bar as rain needles the glass. Kael watches the entrance without seeming to."
    expect(consecutiveTurnsTooSimilar(prev, cur)).toBe(true)
  })

  it("allows clearly different consecutive narration", () => {
    const prev = "Snow crowns the Frosthold wall while wolves circle distant tents."
    const cur = "Rivervale market bustles under paper lanterns; a bard argues with a fishmonger."
    expect(consecutiveTurnsTooSimilar(prev, cur)).toBe(false)
  })

  it("flags a banned romance cliché and ignores a plain orb of light", () => {
    expect(bannedClicheHits("Her breath hitched as the air crackled.")).toEqual([
      "breath hitched",
      "the air crackled",
    ])
    expect(bannedClicheHits("An orb of light sits on the altar.")).toEqual([])
  })

  it("detects duplicated paragraph lines", () => {
    const shared = "Gran slides a mug toward you with a look that says she already knows your name."
    const prev = `${shared}\n\nThe hearth pops.`
    const cur = `Something changes.\n\n${shared}`
    expect(narrationLinesRepeated(prev, cur)).toContain(
      "gran slides a mug toward you with a look that says she already knows your name",
    )
  })
})