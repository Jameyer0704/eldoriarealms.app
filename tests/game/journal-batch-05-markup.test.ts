import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("journal batch 05 cartoon UI", () => {
  const css = read("components/journal/journal.module.css")
  const tabs = read("components/journal/journal-tabs.tsx")
  const panel = read("components/hud/journal-panel.tsx")
  const questCard = read("components/journal/quest-card.tsx")
  const questNote = read("components/journal/quest-note.tsx")
  const journalEmpty = read("components/journal/journal-empty.tsx")
  const places = read("components/empty-states/places-empty.tsx")
  const choices = read("components/empty-states/choices-empty.tsx")
  const blobs = [css, tabs, panel, questCard, questNote, journalEmpty, places, choices].join("\n")

  it("includes Wren Places and Choices empty copy", () => {
    expect(places).toContain("No places remembered yet")
    expect(places).toContain(
      "The places you walk will gather here, each with its own light and its secrets.",
    )
    expect(places).toContain("Open the map")
    expect(choices).toContain("Nothing lingers yet")
    expect(choices).toContain(
      "The choices you make will be remembered here, and some will come back to you.",
    )
    expect(panel).toContain("No one has taken your measure yet.")
  })

  it("wires segmented journal tabs, progress bar, and quest notes", () => {
    expect(tabs).toContain("JournalTabs")
    expect(css).toMatch(/tabIndicator/)
    expect(css).toMatch(/progressFill/)
    expect(questCard).toContain("Follow this quest")
    expect(questNote).toContain("QuestNoteStack")
    expect(css).toMatch(/questNote/)
    expect(css).toMatch(/min-height:\s*44px/)
    expect(journalEmpty).toContain("empty-quests.webp")
    expect(journalEmpty).toContain("JournalEmpty")
  })

  it("avoids mature copy on journal surfaces", () => {
    expect(blobs).not.toMatch(/\bmature\b|\bnsfw\b|18\+|21\+/i)
  })
})