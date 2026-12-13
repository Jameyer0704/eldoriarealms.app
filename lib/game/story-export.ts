import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import { parseStoryMemory } from "@/lib/game/story-memory"

export interface StoryBookEvent {
  event_type: string
  message: string
  created_at: string
}

export interface StoryBookInput {
  title: string
  events: StoryBookEvent[]
  memory: unknown
}

const KEPT = new Set(["narration", "player_action"])

function clean(text: string): string {
  return text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim()
}

export function storyBookFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
  return `eldoria-${slug || "story"}.md`
}

export function buildStoryBook(input: StoryBookInput): string {
  const title = clean(input.title).slice(0, 120) || "Eldoria"
  const memory = parseStoryMemory(input.memory)
  const journal = buildAdventureJournal(memory)
  const kept = input.events.filter((e) => KEPT.has(e.event_type)).slice(-400)
  const lines: string[] = [`# ${title}`, ""]

  lines.push("## Journal", "")
  if (
    journal.quests.length === 0 &&
    journal.people.length === 0 &&
    journal.places.length === 0 &&
    journal.decisions.length === 0
  ) {
    lines.push("No journal notes yet.", "")
  } else {
    for (const quest of journal.quests) {
      lines.push(`- ${quest.title}: ${quest.objective}`)
    }
    for (const person of journal.people) {
      lines.push(`- ${person.name}, ${person.role}`)
    }
    for (const place of journal.places) {
      lines.push(`- ${place.name}`)
    }
    for (const decision of journal.decisions) {
      lines.push(`- ${decision.text}`)
    }
    lines.push("")
  }

  lines.push("## Story", "")
  for (const event of kept) {
    if (event.event_type === "narration") {
      const decoded = decodeNarrationMessage(event.message)
      const narration = clean(decoded.narration)
      if (!narration) continue
      lines.push(narration, "")
      if (decoded.choices.length > 0) {
        lines.push("You could…", "")
        for (const choice of decoded.choices) lines.push(`- ${clean(choice)}`)
        lines.push("")
      }
    } else {
      const action = clean(event.message)
      if (action) lines.push(action, "")
    }
  }
  return lines.join("\n").trim() + "\n"
}