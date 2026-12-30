import { describe, expect, it } from "vitest"
import {
  assertDmCompletion,
  DM_EMPTY_COMPLETION,
  isBlankDmCompletion,
  isTruncatedDmCompletion,
} from "@/lib/ai/dm-completion"

describe("dm-completion", () => {
  it("treats nullish and whitespace-only text as blank", () => {
    expect(isBlankDmCompletion("")).toBe(true)
    expect(isBlankDmCompletion("   \n\t")).toBe(true)
    expect(isBlankDmCompletion(undefined)).toBe(true)
    expect(isBlankDmCompletion("Rivervale awaits.")).toBe(false)
  })

  it("assertDmCompletion throws DM_EMPTY_COMPLETION for blank output", () => {
    expect(() => assertDmCompletion("")).toThrow(DM_EMPTY_COMPLETION)
    expect(assertDmCompletion("  A hook.  ")).toBe("  A hook.  ")
  })

  it("isTruncatedDmCompletion distinguishes cut-offs from closed beats", () => {
    expect(isTruncatedDmCompletion("The rope frays where")).toBe(true)
    expect(isTruncatedDmCompletion("The rope frays where you grip it.")).toBe(false)
  })

  it("accepts a finished choice beat whose last action ends on a short word", () => {
    const beat = [
      "Maren waits by the wet crates and watches the ferry ropes.",
      "[CHOICES]",
      "Ask who moved the lamps",
      "Look at the tide marks",
      "Talk to me",
    ].join("\n")
    expect(isTruncatedDmCompletion(beat, "stop")).toBe(false)
    expect(isTruncatedDmCompletion(beat.replace("Talk to me", "Wait for you"), "stop")).toBe(false)
    expect(isTruncatedDmCompletion(beat.replace("Talk to me", "Look at it"), "stop")).toBe(false)
  })

  it("accepts finished narration when the model stops on a bare choices marker", () => {
    const beat = "The lantern swings once, then steadies over the quay.\n[CHOICES]"
    expect(isTruncatedDmCompletion(beat, "stop")).toBe(false)
  })

  it("still rejects a mid-clause cut and a token-capped unfinished beat", () => {
    expect(isTruncatedDmCompletion("Orren grips the rail, his knuckles white where", "stop")).toBe(true)
    expect(isTruncatedDmCompletion("The rope frays where", "length")).toBe(true)
    expect(
      isTruncatedDmCompletion("Orren grips the rail, his knuckles white where\n[CHOICES]\nWait", "stop"),
    ).toBe(true)
  })
})