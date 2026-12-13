import { describe, expect, it } from "vitest"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"

function memory() {
  return createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
}

describe("buildAdventureJournal", () => {
  it("returns an empty journal for null", () => {
    expect(buildAdventureJournal(null)).toEqual({ quests: [], people: [], places: [], decisions: [] })
  })

  it("lists the seeded quest as active and keeps Rivervale", () => {
    const journal = buildAdventureJournal(memory())
    expect(journal.quests[0]).toMatchObject({
      id: "main_hollow_crown",
      status: "active",
      kind: "main",
      objective: "Learn why names are vanishing in Rivervale",
      objectiveDone: false,
    })
    expect(journal.places.map((p) => p.name)).toEqual(["Rivervale"])
    expect(journal.people).toEqual([])
  })

  it("puts completed quests after active ones and shows the open objective", () => {
    const m = memory()
    m.quests = [
      {
        id: "done",
        title: "Old road",
        kind: "side",
        status: "complete",
        reward: "",
        objectives: [{ id: "a", text: "Walk", done: true }],
      },
      {
        id: "now",
        title: "Lantern",
        kind: "main",
        status: "active",
        reward: "",
        objectives: [
          { id: "a", text: "Find the wick", done: true },
          { id: "b", text: "Light it", done: false },
        ],
      },
    ]
    const journal = buildAdventureJournal(m)
    expect(journal.quests.map((q) => q.id)).toEqual(["now", "done"])
    expect(journal.quests[0].objective).toBe("Light it")
    expect(journal.quests[0].objectiveDone).toBe(false)
    expect(journal.quests[1].objectiveDone).toBe(true)
  })

  it("dedupes quests and places and appends the current scene", () => {
    const m = memory()
    m.quests = [...m.quests, m.quests[0]]
    m.places = ["Rivervale", "rivervale", "Frosthold"]
    m.scene = { ...m.scene, where: "Silkwood" }
    const journal = buildAdventureJournal(m)
    expect(journal.quests.filter((q) => q.id === "main_hollow_crown")).toHaveLength(1)
    expect(journal.places.map((p) => p.name)).toEqual(["Rivervale", "Frosthold", "Silkwood"])
  })

  it("lists recruited companions without bond numbers and met NPCs with a faction", () => {
    const m = memory()
    m.companions = m.companions.map((c) =>
      c.id === "companion_squire" ? { ...c, recruited: true, affection: 6 } : c,
    )
    const kael = m.npcs.find((n) => n.id === "kael_rivervale")
    if (!kael) throw new Error("missing Kael")
    kael.disposition = "wary"
    kael.affection = 2
    const journal = buildAdventureJournal(m)
    const miri = journal.people.find((p) => p.id === "companion_squire")
    expect(miri).toMatchObject({ kind: "companion", detail: "Traveling with you", factionName: null })
    expect(JSON.stringify(miri)).not.toMatch(/affection|6/)
    const met = journal.people.find((p) => p.id === "kael_rivervale")
    expect(met).toMatchObject({ kind: "npc", factionName: "The Veiled Circle", detail: "wary" })
    expect(journal.people.find((p) => p.id === "sera_llerivalen")).toBeUndefined()
  })

  it("hides secrets, cues, and untouched cast", () => {
    const m = memory()
    m.secrets = ["The queen is the thief"]
    m.journal = [
      {
        id: "j1",
        subjectId: "kael_rivervale",
        subjectName: "Kael Thornmantle",
        kind: "confession",
        title: "A vow",
        memory: "He promised the inn",
        cue: "DM ONLY CUE PHRASE",
        consumed: false,
      },
    ]
    m.facts = ["You spared the courier", "You spared the courier", "You kept the letter"]
    m.threads = [{ id: "hollow_crown", title: "The Hollow Crown", stakes: "x", status: "resolved" }]
    m.promises = [{ id: "p1", who: "Miri", text: "Wait by the gate", status: "kept" }]
    const journal = buildAdventureJournal(m)
    const blob = JSON.stringify(journal)
    expect(blob).not.toMatch(/DM ONLY CUE PHRASE|The queen is the thief|He promised the inn/)
    expect(journal.decisions.map((d) => d.text)).toEqual([
      "You spared the courier",
      "You kept the letter",
      "The Hollow Crown — resolved",
      "Miri: Wait by the gate — kept",
    ])
    expect(journal.people).toEqual([])
  })
})