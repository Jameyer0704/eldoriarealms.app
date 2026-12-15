import { expect, it } from "vitest"
import { buildAdventureJournal, buildReaderJournal } from "@/lib/game/adventure-journal"
import { createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"
import { moveTide, tideStart, tideView } from "@/lib/game/tideglass"
import { voyageJournal } from "@/lib/game/voyage-journal"

const first = ["ferry", "align", "pact", "hide"]
const second = [...first, "bell", "melt", "share", "break"]
const third = [...second, "archive", "lbm", "witness"]
function play(path: string[]) {
  return path.reduce((s, action) => {
    const next = moveTide(s, action, () => 7)
    if (!next) throw new Error(action)
    return next
  }, tideStart())
}

it.each([first, second, third].map((moves, index) => ({ moves, count: index + 1 })))(
  "reopens $count chapters and shows only visited places at court",
  ({ moves, count }) => {
    const save = play([...moves, "court"])
    const log = voyageJournal(save)
    expect(log.chapters).toHaveLength(count)
    expect(log.chapters.every((chapter) => chapter.complete)).toBe(true)
    expect(log.chapters.flatMap((c) => c.entries.map((e) => e.text))).toEqual(
      tideView(save).journal,
    )
    expect(log.places.includes("Salt Archive")).toBe(count === 3)
    expect(log.people.some((p) => p.name === "Neris Reed")).toBe(count >= 2)
    expect(log.places.at(-1)).toBe("The Sunken Court")
    expect(log.outcomes).toHaveLength(count)
  },
)

it("changes the lead at each decision without giving away the seal order", () => {
  const leads = third.map((_, i) => voyageJournal(play(third.slice(0, i))).goal)
  expect(new Set(leads).size).toBe(third.length)
  expect(leads[3]).not.toContain("petition")
  expect(leads[9]).not.toMatch(/Lantern|Bell|Moon/)
  expect(leads[10]).toContain("mirror writ")
  const miss = voyageJournal(play([...second, "archive", "bml"]))
  expect(miss.goal).not.toContain("mirror writ")
  expect(miss.chapters.at(-1)?.complete).toBe(false)
})

it("keeps active quests and private notes separate from authored voyage history", () => {
  const base = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
  const memory = parseStoryMemory(
    JSON.parse(
      JSON.stringify({
        ...base,
        starterScenarioId: "sunken-court",
        tideglass: play([...third, "court"]),
        playerNotes: "PRIVATE_MARGIN",
        places: ["Moon Garden", "moon garden"],
      }),
    ),
  )!
  const before = buildAdventureJournal(memory)
  const journal = buildReaderJournal(memory)
  expect(journal.voyage?.goal).toContain("Visit Ysra Venn")
  expect(journal.quests).toEqual(before.quests)
  expect(journal.people.find((p) => p.name === "Ysra Venn")?.detail).toContain("Witness chambers")
  expect(journal.people.find((p) => p.name === "Neris Reed")?.detail).toBe("Retired inland")
  expect(journal.places.filter((p) => p.name.toLowerCase() === "moon garden")).toHaveLength(1)
  expect(journal.decisions[2].text).toContain("palace service")
  expect(JSON.stringify(journal)).not.toContain("PRIVATE_MARGIN")
  expect(buildAdventureJournal(memory)).toEqual(before)
  expect(buildReaderJournal(base)).toEqual({ ...buildAdventureJournal(base), voyage: null })
})

it("preserves a private ending without offering an unavailable hearing", () => {
  const route = [...first, "bell", "melt", "solo", "break", "archive", "bml"]
  expect(voyageJournal(play(route)).goal).toContain("Entrust")
  const log = voyageJournal(play([...route, "shelter", "court"]))
  expect(log.goal).toContain("thumbprint")
  expect(log.people[0].whereabouts).toContain("home ferry")
})
