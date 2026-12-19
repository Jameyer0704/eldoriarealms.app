import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("journal batch C markup copy", () => {
  const journalPanel = read("components/hud/journal-panel.tsx")
  const journalQuests = read("components/journal/journal-quests.tsx")
  const questCard = read("components/journal/quest-card.tsx")
  const rumourList = read("components/journal/rumour-list.tsx")
  const beatList = read("components/journal/beat-list.tsx")
  const css = read("components/journal/journal.module.css")

  const notes = read("lib/game/quests/notes.ts")
  const placesEmpty = read("components/empty-states/places-empty.tsx")
  const choicesEmpty = read("components/empty-states/choices-empty.tsx")
  const journalTabs = read("components/journal/journal-tabs.tsx")
  const blobs = [journalPanel, journalQuests, journalTabs, questCard, rumourList, beatList, css, notes, placesEmpty, choicesEmpty].join("\n")

  it("includes exact tab, filter, heading, and empty strings", () => {
    for (const s of [
      "Journal",
      "Quests",
      "Bonds",
      "Places",
      "Choices",
      "All",
      "Main",
      "Romance",
      "Factions",
      "Main story",
      "Romances",
      "Factions & the realm",
      "Completed",
      "No quests yet. Follow a lead and one will find you.",
      "No romance has begun. Spend time with someone who catches your eye.",
      "No faction has asked for you yet.",
      "Nothing finished yet.",
      "No rumours have reached you yet.",
      "Story beats",
      "The tale has not turned yet.",
      "Follow this quest",
      "Following",
      "Show steps",
      "Hide steps",
      "Done · ",
      "Now · ",
      "You chose:",
      "New quest:",
      "Quest updated:",
      "Quest complete:",
      "Reward:",
      "No places remembered yet",
      "Open the map",
      "Nothing lingers yet",
      "No one has taken your measure yet.",
    ]) {
      expect(blobs).toContain(s)
    }
  })

  it("keeps 44px tap targets and no mature copy on public journal surfaces", () => {
    expect(css).toMatch(/min-height:\s*44px/)
    expect(blobs).not.toMatch(/\bmature\b|\bnsfw\b|18\+|21\+/i)
  })

  it("uses four equal journal tabs without horizontal overflow hooks", () => {
    expect(journalPanel).toMatch(/overflow-x-hidden/)
    expect(css).toMatch(/grid-template-columns:\s*repeat\(4/)
  })
})