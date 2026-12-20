import { describe, expect, it, vi } from "vitest"
import { isTruncatedDmCompletion } from "@/lib/ai/dm-completion"
import { recoverDmOutput } from "@/lib/game/dm-output"
import { ensurePlayableChoices } from "@/lib/game/dm-choices"
import { readDmStream } from "@/lib/ai/read-dm-stream"

function sseResponse(chunks: string[]) {
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, { status: 200 })
}

describe("truncated DM stream detection", () => {
  it("flags live-audit cut-off samples", () => {
    expect(isTruncatedDmCompletion("Orren grips the rail, his knuckles white where")).toBe(true)
    expect(isTruncatedDmCompletion("'The harbor's quiet tonight,' he")).toBe(true)
    expect(isTruncatedDmCompletion("Lamplight pools on cracked stone. The")).toBe(true)
  })

  it("accepts finished narration and roll-only endings", () => {
    expect(isTruncatedDmCompletion("Orren nods. \"We should ring the bell.\"")).toBe(false)
    expect(isTruncatedDmCompletion("The clerk stiffens.\n🎲 ROLL: d20+2 for Persuasion (DC 12)")).toBe(false)
    expect(isTruncatedDmCompletion("🎲 ROLL: d20+2 Stealth (DC 14)")).toBe(false)
    expect(isTruncatedDmCompletion("Roll a Stealth check")).toBe(false)
    expect(isTruncatedDmCompletion("You count your breaths.", "stop")).toBe(false)
  })

  it("treats token-limit finishReason as truncated", () => {
    expect(isTruncatedDmCompletion("A complete sentence.", "length")).toBe(true)
  })
})

describe("DM stream client handling", () => {
  it("surfaces server errors instead of accepting an unfinished stream", async () => {
    await expect(
      readDmStream(sseResponse(['data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n']), () => {}),
    ).rejects.toThrow("DM_UNAVAILABLE")
  })

  it("does not confirm a turn when the stream ends without done", async () => {
    const onText = vi.fn()
    await expect(
      readDmStream(
        sseResponse(['data: {"type":"delta","text":"An unfinished line"}\n\n']),
        onText,
      ),
    ).rejects.toThrow("TURN_UNCONFIRMED")
    expect(onText).toHaveBeenCalled()
  })
})

describe("missing choice block fallback", () => {
  it("pads recoverDmOutput when the model omits [CHOICES]", () => {
    const out = recoverDmOutput("The tide observatory is still. Orren watches the harbor.")
    expect(out.parsed.diceRollRequested).toBeFalsy()
    expect(out.choices.length).toBeGreaterThanOrEqual(2)
    expect(out.choices.length).toBeLessThanOrEqual(4)
  })

  it("keeps a roll-only beat playable", () => {
    const out = recoverDmOutput("🎲 ROLL: d20+2 for Stealth (DC 14)")
    expect(out.parsed.diceRollRequested?.purpose).toBe("Stealth")
    expect(out.narration).toMatch(/ROLL:/)
    expect(out.narration).not.toBe("The scene holds.")
    expect(out.choices).toEqual([])
  })

  it("ensurePlayableChoices fills malformed or empty blocks for UI", () => {
    expect(ensurePlayableChoices([]).length).toBeGreaterThanOrEqual(2)
    expect(ensurePlayableChoices(["risk: Slip past the guard"]).length).toBeGreaterThanOrEqual(2)
  })
})