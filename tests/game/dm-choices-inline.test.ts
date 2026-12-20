import { describe, expect, it } from "vitest"
import {
  parseInlineYouCouldChoices,
  playableNarration,
  splitChoicesFromDmText,
  stripInlineChoiceProse,
} from "@/lib/game/dm-choices"
import { recoverDmOutput } from "@/lib/game/dm-output"

describe("inline You could choice fallback", () => {
  const inline =
    "Salt air clings to the rigging.\nYou could — Ask the ferryman — Inspect the crate — Wait by the mast"

  it("parses em-dash inline hints into distinct choices", () => {
    const parsed = parseInlineYouCouldChoices(inline)
    expect(parsed?.choices).toEqual([
      "Ask the ferryman",
      "Inspect the crate",
      "Wait by the mast",
    ])
    expect(parsed?.narration).toBe("Salt air clings to the rigging.")
    expect(splitChoicesFromDmText(inline).choices).toEqual(parsed!.choices)
  })

  it("strips duplicate inline hints when chips are shown", () => {
    const played = playableNarration(inline)
    expect(played.choices.length).toBeGreaterThanOrEqual(2)
    expect(played.narration).not.toMatch(/You could/i)
    expect(stripInlineChoiceProse(inline, true)).toBe("Salt air clings to the rigging.")
  })

  it("turns repeated You could sentences into choices", () => {
    const played = playableNarration(
      "The ferryman waits by the lantern. You could press him for the tide table. You could pay the toll and board.",
    )
    expect(played.choices).toEqual([
      "press him for the tide table",
      "pay the toll and board",
    ])
    expect(played.narration).toBe("The ferryman waits by the lantern.")
    expect(played.narration).not.toMatch(/You could/i)
  })

  it("recovers inline hints for persistence instead of leaving prose-only turns", () => {
    const recovered = recoverDmOutput(inline)
    expect(recovered.choices).toEqual([
      "Ask the ferryman",
      "Inspect the crate",
      "Wait by the mast",
    ])
    expect(recovered.narration).not.toMatch(/You could/i)
  })

  it("wires latest-beat choice cards to the play action handler", async () => {
    const fs = await import("node:fs")
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/onChoiceSelect=/)
    expect(board).toMatch(/choices=\{\[\.\.\.suggestions\]\}/)
    const panel = fs.readFileSync("components/hud/narration-panel.tsx", "utf8")
    expect(panel).toMatch(/choices=\{isLatest \? choices : \[\]\}/)
    expect(panel).toMatch(/onChoiceSelect=\{isLatest \? onChoiceSelect : undefined\}/)
  })

  it("renders scene action buttons outside the closed Options tray", async () => {
    const fs = await import("node:fs")
    const src = fs.readFileSync("components/game-board.tsx", "utf8")
    const tray = src.indexOf('id="move-options"')
    const buttons = src.indexOf("{(!journey || journey === currentLocation) && actionButtons}")
    expect(buttons).toBeGreaterThan(-1)
    expect(tray).toBeGreaterThan(buttons)
    expect(src.indexOf("<ApproachPills")).toBeLessThan(tray)
    expect(src.indexOf("<QuickGlanceStrip")).toBeLessThan(tray)
  })

  it("pads playableNarration for a choiceless non-roll beat", () => {
    const played = playableNarration("The ferry waits at the lantern dock.")
    expect(played.choices.length).toBeGreaterThanOrEqual(2)
  })
})
