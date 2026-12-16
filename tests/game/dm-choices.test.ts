import { describe, expect, it } from "vitest"
import {
  decodeNarrationMessage,
  playableNarration,
  encodeNarrationMessage,
  splitChoicesFromDmText,
} from "@/lib/game/dm-choices"

describe("dm choices", () => {
  it("parses [CHOICES] block from model text", () => {
    const raw = `The alley glows.\n\n[CHOICES]\n1. Follow the stranger\n2. Call for the guard`
    const { narration, choices } = splitChoicesFromDmText(raw)
    expect(narration).toContain("alley")
    expect(choices.slice(0, 2)).toEqual(["Follow the stranger", "Call for the guard"])
    expect(choices).toHaveLength(2)
  })

  it("never adds filler and filters old padding without dropping scene actions", () => {
    const raw = "The door opens.\n\n[CHOICES]\n1. Take the bold risk now"
    expect(splitChoicesFromDmText(raw).choices).toEqual([])
    const old = encodeNarrationMessage("The ferry waits.", [
      "heart: Ask the fare", "wit: Ask the fare", "Show what you feel.",
    ])
    expect(playableNarration(old).choices).toEqual(["heart: Ask the fare"])
    expect(decodeNarrationMessage(old).choices).toHaveLength(3)
    expect(splitChoicesFromDmText("No choices here.").choices).toEqual([])
  })

  it("round-trips choices in narration suffix", () => {
    const stored = encodeNarrationMessage("Scene text.", ["Peek inside", "Walk away"])
    const decoded = decodeNarrationMessage(stored)
    expect(decoded.narration).toBe("Scene text.")
    expect(decoded.choices).toEqual(["Peek inside", "Walk away"])
  })
})