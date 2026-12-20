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
})