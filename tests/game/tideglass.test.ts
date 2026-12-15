import { describe, expect, it, vi } from "vitest"
import { readTide, moveTide, tideStart, tideView, type TideSave } from "@/lib/game/tideglass"
import {
  compactMemoryForPrompt,
  parseStoryMemory,
  createEmptyStoryMemory,
} from "@/lib/game/story-memory"
import { applyStarterScenario, starterScenarioById } from "@/lib/game/starter-scenarios"

function reopen(save: TideSave) {
  const base = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const story = applyStarterScenario(base, starterScenarioById("sunken-court")!)
  return parseStoryMemory(
    JSON.parse(JSON.stringify({ ...story, tideglass: save, playerNotes: "PRIVATE_DRAFT" })),
  )!
}

function play(ids: string[], die = 8) {
  return ids.reduce((save, id) => {
    const result = moveTide(save, id, () => die)
    expect(result).toBeDefined()
    return reopen(result!).tideglass!
  }, tideStart())
}

describe("Tideglass in a reopened campaign", () => {
  it.each([
    ["ferry", "Wakeglass", "empty berths", false],
    ["writ", "Seal of the Ninth Bell", "still waiting", true],
  ] as const)("remembers %s at low tide", (side, item, description, restored) => {
    const first = play([side])
    expect(tideView(first).item?.name).toBe(item)
    expect(tideView(first).place).toBe("Tide Observatory")
    const returned = tideView(play([side, "align", "pact"]))
    expect(returned.place).toBe("Lantern Quay")
    expect(returned.scene).toContain(description)
    expect(returned.canRestore).toBe(restored)
    expect(returned.choices.some((c) => c.id === "restore")).toBe(restored)
  })
  it("trades the relic, carries a courtship to dawn, and preserves it in narrator context", () => {
    const save = play(["ferry", "trade", "dance", "restore", "court"])
    const memory = reopen(save)
    expect(tideView(save).spent).toBe(true)
    expect(memory.tideglass?.die).toBeUndefined()
    expect(compactMemoryForPrompt(memory, 700)).toContain("Ysra Venn (31), Courting")
    expect(compactMemoryForPrompt(memory)).not.toContain("PRIVATE_DRAFT")
    expect(tideView(save).choices).toEqual([])
  })
  it("a rival refuses to sign even after a successful roll", () => {
    const save = play(["writ", "align", "defy"], 20)
    expect(tideView(save).proof).toBe(true)
    expect(moveTide(save, "restore", () => 20)).toBeUndefined()
    expect(tideView(save).dialogue).toContain("Ysra")
  })
  it("rolls only once and only at the observatory", () => {
    const dice = vi.fn(() => 9)
    let save = tideStart()
    for (const id of ["ferry", "align", "dance", "restore"]) save = moveTide(save, id, dice)!
    expect(tideView(save).total).toBe(13)
    expect(moveTide(save, "align", dice)).toBeUndefined()
    expect(dice).toHaveBeenCalledTimes(1)
  })
  it("leaves existing adventures alone", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    expect(parseStoryMemory(base)?.tideglass).toBeUndefined()
    expect(parseStoryMemory({ ...base, tideglass: tideStart() })?.tideglass).toBeUndefined()
  })
  it.each([
    { version: 1, moves: ["court"] },
    { version: 1, moves: ["writ", "align"], die: 21 },
    { version: 1, moves: ["ferry", "trade"], die: 13 },
    { version: 1, moves: ["writ", "align", "defy", "restore"], die: 18 },
    { version: 1, moves: ["ferry", "align", "pact", "restore"], die: 8 },
    { version: 2, moves: [] },
  ])("drops impossible histories %#", (raw) => expect(readTide(raw)).toBeUndefined())
})
