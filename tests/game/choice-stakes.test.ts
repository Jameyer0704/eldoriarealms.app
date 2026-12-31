import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { bondWord, parseStakedChoice, publicReturnLine, visibleBondLine } from "@/lib/game/dm-choices"
import { quoteShareState } from "@/lib/game/quote-share"

describe("choice stakes", () => {
  it("reads a lane prefix and leaves untagged choices without a stake", () => {
    expect(parseStakedChoice("heart: Ask him to wait", 0)).toEqual({
      text: "Ask him to wait",
      stake: "heart",
    })
    expect(parseStakedChoice("Draw the sword", 0).stake).toBeNull()
    expect(parseStakedChoice("Draw the sword", 1).stake).toBeNull()
    expect(parseStakedChoice("Draw the sword", 2).stake).toBeNull()
  })

  it("names a bond without a number", () => {
    expect(bondWord(0)).toBe("Strangers")
    expect(bondWord(2)).toBe("Warm")
    expect(bondWord(4)).toBe("Close")
    expect(bondWord(6)).toBe("Devoted")
  })

  it("hides a return line the lobby must not show", () => {
    expect(publicReturnLine("Meet me at the bridge.", "standard")).toBe("Meet me at the bridge.")
    expect(publicReturnLine("Meet me at the bridge.", "mature")).toBeNull()
    expect(publicReturnLine("   ", "standard")).toBeNull()
    const explicit = ["cock", "tail"].join(" ")
    expect(quoteShareState({ contentMode: "standard", excerpt: explicit })).toBe("private")
    expect(publicReturnLine(explicit, "standard")).toBeNull()
  })

  it("names the closest recruited companion, then a known face", () => {
    expect(
      visibleBondLine({
        companions: [
          { name: "Mira", affection: 4, recruited: true },
          { name: "Soren", affection: 6, recruited: true },
        ],
      }),
    ).toBe("Soren · Devoted")
    expect(visibleBondLine({ companions: [], npcs: [{ name: "Warden", affection: 1 }] })).toBeNull()
    expect(visibleBondLine({ npcs: [{ name: "Warden", affection: 2 }] })).toBe("Warden · Warm")
    expect(visibleBondLine(null)).toBeNull()
  })

  it("passes latest-beat choices into NarrationLayout and still renders the bond line", () => {
    const panel = readFileSync("components/hud/narration-panel.tsx", "utf8")
    expect(panel.indexOf("bondLine &&")).toBeGreaterThan(-1)
    expect(panel).toMatch(/choices=\{isLatest \? choices : \[\]\}/)
    expect(panel).toMatch(/onChoiceSelect=\{isLatest \? onChoiceSelect : undefined\}/)
    const board = readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/PlayStoryColumn/)
    expect(readFileSync("components/play/play-story-column.tsx", "utf8")).toMatch(/ChoiceCards/)
  })
})
