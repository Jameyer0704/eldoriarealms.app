import { describe, expect, it, vi } from "vitest"
import { emitOpeningProse } from "@/lib/game/turn/turn-opening"
import { OPENING_FALLBACK_NARRATION } from "@/lib/game/opening-prologue"
import { splitChoicesFromDmText } from "@/lib/game/dm-choices"
import { LOOK_A_TAG } from "@/lib/game/narration/choices"

describe("opening narration stream", () => {
  it("emits the first sentence before the rest of the opening", () => {
    const chunks: string[] = []
    emitOpeningProse("Rain needles the square. The stranger waits.", (text) => chunks.push(text))
    expect(chunks[0]).toMatch(/^Rain needles the square\./)
    expect(chunks.join("")).toContain("The stranger waits.")
  })

  it("strips an as-you opener from streamed opening prose", () => {
    const onDelta = vi.fn()
    emitOpeningProse("As you read the book, twelve names fade. Ysra waits.", onDelta)
    expect(onDelta.mock.calls.join(" ")).not.toMatch(/As you/i)
  })

  it("keeps the fallback opening on three tagged choices", () => {
    const split = splitChoicesFromDmText(OPENING_FALLBACK_NARRATION)
    expect(split.choices).toHaveLength(3)
    expect(split.choices.every((line) => LOOK_A_TAG.test(line))).toBe(true)
  })
})
