import { describe, expect, it } from "vitest"
import {
  decodeNarrationMessage,
  encodeNarrationMessage,
  splitChoicesFromDmText,
} from "@/lib/game/dm-choices"

describe("dm choices", () => {
  it("parses [CHOICES] block from model text", () => {
    const raw = `The alley glows.\n\n[CHOICES]\n1. Follow the stranger\n2. Call for the guard`
    const { narration, choices } = splitChoicesFromDmText(raw)
    expect(narration).toContain("alley")
    expect(choices).toEqual(["Follow the stranger", "Call for the guard"])
  })

  it("round-trips choices in narration suffix", () => {
    const stored = encodeNarrationMessage("Scene text.", ["Peek inside", "Walk away"])
    const decoded = decodeNarrationMessage(stored)
    expect(decoded.narration).toBe("Scene text.")
    expect(decoded.choices).toEqual(["Peek inside", "Walk away"])
  })
})