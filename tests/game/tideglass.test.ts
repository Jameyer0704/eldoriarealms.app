import { courtLetter } from "@/lib/game/court-letter"
import { describe, expect, it, vi } from "vitest"
import {
  courtThreads,
  readTide,
  moveTide,
  tideStart,
  tideView,
  type TideSave,
} from "@/lib/game/tideglass"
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
  it.each([
    ["restore", 7, "long table", true],
    ["publish", 5, "public hearings", true],
    ["hide", 3, "balcony", false],
  ] as const)("makes %s change both the dive and return visit", (ending, bonus, place, silver) => {
    const start = ["writ", "trade", "dance", ending, "bell"]
    const page = tideView(play(start))
    expect(page.choices.map((c) => c.id)).toEqual(["dive"])
    expect(page.choices[0].stake).toContain(`+ ${bonus}`)
    const back = tideView(play([...start, "dive", "share"]))
    expect(back.scene).toContain(place)
    expect(back.tie).toBe("Partners")
    expect(back.silver).toBe(silver)
    expect(back.choices.some((c) => c.id === "break")).toBe(silver)
  })
  it("lets a rival repair the bond and spend a second relic after reloading", () => {
    const path = ["ferry", "align", "defy", "hide", "bell", "melt", "share", "break"]
    const save = play(path)
    expect(tideView(save)).toMatchObject({ tie: "Reconciled", spent: true, broken: true })
    expect(tideView(save).scene).toContain("one-way ticket")
    const court = play([...path, "court"])
    const context = compactMemoryForPrompt(reopen(court))
    expect(context).toContain("Reconciled")
    expect(context).toContain("toll ends")
    expect(context).not.toContain("PRIVATE_DRAFT")
    expect(tideView(court).choices).toEqual([])
  })
  it("keeps both rolls and leaves a way out for a solo player after two misses", () => {
    const start = ["writ", "align", "pact", "hide", "bell", "dive", "solo"]
    const save = play(start, 1)
    expect(save).toMatchObject({ die: 1, diveDie: 1 })
    expect(tideView(save).choices.map((c) => c.id)).toEqual(["pay"])
    expect(tideView(play([...start, "pay"], 1)).scene).toContain("A year later")
    expect(readTide({ ...save, moves: [...start, "sing"] })).toBeUndefined()
    expect(readTide({ ...save, moves: [...start, "break"] })).toBeUndefined()
    expect(readTide({ ...save, diveDie: 0 })).toBeUndefined()
    expect(readTide({ ...save, diveDie: undefined })).toBeUndefined()
  })
  it("does not extend old completed tales or accept a second use of a traded relic", () => {
    const path = ["writ", "trade", "pact", "publish"]
    const court = play([...path, "court"])
    expect(tideView(court)).toMatchObject({
      complete: true,
      place: "The Sunken Court",
      choices: [],
    })
    expect(readTide({ ...court, moves: [...court.moves, "dive"], diveDie: 20 })).toBeUndefined()
    expect(readTide({ ...court, moves: [...path, "bell", "melt"] })).toBeUndefined()
  })
  it("reaches court by every legal branch for fixed low and high rolls", () => {
    const endings = new Set<string>()
    function visit(save: TideSave, die: number) {
      const view = tideView(save)
      if (view.complete) {
        endings.add(save.moves[7] || "direct")
        return
      }
      expect(view.choices.length).toBeGreaterThan(0)
      expect(view.scene).toBeTruthy()
      expect(view.journal).toHaveLength(view.step)
      for (const option of view.choices) visit(moveTide(save, option.id, () => die)!, die)
    }
    for (const die of [1, 20]) visit(tideStart(), die)
    expect(endings).toEqual(new Set(["pay", "sing", "break", "direct"]))
  })
  it("only suggests earned, unspent relics and honors the relationship decision at court", () => {
    const path = ["ferry", "align", "dance", "hide", "bell", "melt", "solo", "break"]
    expect(courtThreads(play(path))).toEqual([])
    const prompts = courtThreads(play([...path, "court"])).join(" ")
    expect(prompts).toContain("lantern keepers")
    expect(prompts).toContain("safely home")
    expect(prompts).not.toMatch(/Wakeglass|clapper|another dance/)
    const short = courtThreads(play(["writ", "align", "dance", "publish", "court"])).join(" ")
    expect(short).toContain("Seal of the Ninth Bell")
    expect(short).toContain("another dance")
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

describe("court correspondence", () => {
  it("waits for court and remembers the choice to part even after a dance", () => {
    const path = ["ferry", "align", "dance", "hide", "bell", "melt", "solo", "break"]
    expect(courtLetter(play(path))).toBeUndefined()
    const letter = courtLetter(play([...path, "court"]))!
    expect(letter.heading).toContain("home ferry")
    expect(letter.question).toContain("friends")
    expect(letter.news).toContain("bell")
    expect(JSON.stringify(letter)).not.toMatch(/dance|house|romance/)
  })
  it("remembers a season at court without assuming a reply", () => {
    const path = [
      "writ",
      "trade",
      "dance",
      "restore",
      "bell",
      "dive",
      "share",
      "sing",
      "archive",
      "mlb",
      "witness",
      "court",
    ]
    const save = play(path)
    const letter = courtLetter(save)!
    expect(letter.name).toBe("Orren Vale")
    expect(letter.heading).toContain("archives")
    expect(letter.question).toContain("dance")
    expect(letter.defer).toContain("time")
    const prompt = compactMemoryForPrompt(reopen(save))
    expect(prompt).toContain(letter.question)
    expect(prompt).not.toContain(letter.reply)
    expect(prompt).not.toContain("PRIVATE_DRAFT")
  })
  it("keeps rivalry and reconciliation distinct", () => {
    const path = ["ferry", "align", "defy", "publish"]
    expect(courtLetter(play([...path, "court"]))?.question).toContain("bluff")
    expect(
      courtLetter(play([...path, "bell", "melt", "share", "break", "court"]))?.question,
    ).toContain("truce")
  })
})
