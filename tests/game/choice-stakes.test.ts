import { describe, expect, it } from "vitest"
import { bondWord, parseStakedChoice, publicReturnLine } from "@/lib/game/dm-choices"
import { quoteShareState } from "@/lib/game/quote-share"

describe("choice stakes", () => {
  it("reads a lane prefix and falls back by index", () => {
    expect(parseStakedChoice("heart: Ask him to wait", 0)).toEqual({
      text: "Ask him to wait",
      stake: "heart",
    })
    expect(parseStakedChoice("Draw the sword", 0).stake).toBe("risk")
    expect(parseStakedChoice("Draw the sword", 1).stake).toBe("heart")
    expect(parseStakedChoice("Draw the sword", 2).stake).toBe("wit")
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
})