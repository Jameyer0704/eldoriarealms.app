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

const ESCAPE_HTML: Record<string, string> = {
  "&": "&amp;",
  "<": "&lt;",
  ">": "&gt;",
  '"': "&quot;",
  "'": "&#39;",
}

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) => ESCAPE_HTML[ch] ?? ch)
}

const STORY_BOOK_CSS = `
body{margin:0;background:#1a1420;color:#f4efe4;font:16px/1.5 Georgia,serif}
.sheet{max-width:40rem;margin:0 auto;padding:1.5rem}
h1{font-size:1.75rem;color:#e4c27a;margin:0}
h2{font-size:1.15rem;color:#e4c27a}
.kicker{letter-spacing:.2em;text-transform:uppercase;font-size:.75rem;color:#e4c27a}
.chapter{border-top:1px solid #e4c27a;margin-top:1.5rem;padding-top:.75rem}
.narration{white-space:normal}
.action{font-style:italic}
.could{font-size:.9rem;color:#e4c27a}
@media print{
  body{background:#fff;color:#111}
  h1,h2,.kicker{color:#111}
}
`.trim()

function clean(text: string): string {
  return text.replace(/\u0000/g, "").replace(/\r\n/g, "\n").trim()
}

function keptStoryEvents(events: StoryBookEvent[]): StoryBookEvent[] {
  return events.filter((e) => KEPT.has(e.event_type)).slice(-400)
}

export function storyBookFilename(title: string): string {
  const slug = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48)
  return `eldoria-${slug || "story"}.md`
}

export function storyBookHtmlFilename(title: string): string {
  return storyBookFilename(title).replace(/\.md$/, ".html")
}

function htmlParagraph(className: string, text: string): string {
  const body = escapeHtml(clean(text)).replace(/\n/g, "<br>")
  return `<p class="${className}">${body}</p>`
}

function buildJournalHtml(memory: ReturnType<typeof parseStoryMemory>): string {
  const journal = buildAdventureJournal(memory)
  if (
    journal.quests.length === 0 &&
    journal.people.length === 0 &&
    journal.places.length === 0 &&
    journal.decisions.length === 0
  ) {
    return `<p>${escapeHtml("No journal notes yet.")}</p>`
  }
  const parts: string[] = []
  for (const quest of journal.quests) {
    parts.push(`<p>${escapeHtml(`${quest.title}: ${quest.objective}`)}</p>`)
  }
  for (const person of journal.people) {
    parts.push(`<p>${escapeHtml(`${person.name}, ${person.role}`)}</p>`)
  }
  for (const place of journal.places) {
    parts.push(`<p>${escapeHtml(place.name)}</p>`)
  }
  for (const decision of journal.decisions) {
    parts.push(`<p>${escapeHtml(decision.text)}</p>`)
  }
  return parts.join("\n")
}

function buildStoryChaptersHtml(kept: StoryBookEvent[]): string {
  const chunks: string[] = []
  let chapter = 0
  let open = false
  const closeChapter = () => {
    if (open) {
      chunks.push("</section>")
      open = false
    }
  }
  for (const event of kept) {
    if (event.event_type === "narration") {
      const decoded = decodeNarrationMessage(event.message)
      const narration = clean(decoded.narration)
      if (!narration) continue
      closeChapter()
      chapter += 1
      chunks.push(`<section class="chapter"><h2>Chapter ${chapter}</h2>`)
      chunks.push(htmlParagraph("narration", narration))
      if (decoded.choices.length > 0) {
        chunks.push(`<p class="could">${escapeHtml("You could…")}</p><ul>`)
        for (const choice of decoded.choices) {
          chunks.push(`<li>${escapeHtml(clean(choice))}</li>`)
        }
        chunks.push("</ul>")
      }
      open = true
    } else {
      const action = clean(event.message)
      if (!action) continue
      if (!open) {
        chapter += 1
        chunks.push(`<section class="chapter"><h2>Chapter ${chapter}</h2>`)
        open = true
      }
      chunks.push(htmlParagraph("action", action))
    }
  }
  closeChapter()
  return chunks.join("\n")
}

export function formatStoryBookHtml(input: StoryBookInput): string {
  const title = clean(input.title).slice(0, 120) || "Eldoria"
  const memory = parseStoryMemory(input.memory)
  const kept = keptStoryEvents(input.events)
  const safeTitle = escapeHtml(title)
  const journal = buildJournalHtml(memory)
  const story = buildStoryChaptersHtml(kept)
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<title>${safeTitle}</title>
<style>${STORY_BOOK_CSS}</style>
</head>
<body>
<article class="sheet">
<header>
<p class="kicker">Eldoria</p>
<h1>${safeTitle}</h1>
</header>
<section>
<h2>Journal</h2>
${journal}
</section>
<section>
<h2>Story</h2>
${story}
</section>
</article>
</body>
</html>
`
}

export function buildStoryBook(input: StoryBookInput): string {
  const title = clean(input.title).slice(0, 120) || "Eldoria"
  const memory = parseStoryMemory(input.memory)
  const journal = buildAdventureJournal(memory)
  const kept = keptStoryEvents(input.events)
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