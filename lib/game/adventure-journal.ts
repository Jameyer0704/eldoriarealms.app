import type { StoryMemory, StoryMemoryNpc, StoryMemoryQuest } from "@/lib/game/story-memory"
import { placeLabel } from "./place-label"
import type { CourtPostscript } from "./court-postscript"
import { voyageJournal } from "@/lib/game/voyage-journal"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { ELDORIA_FACTIONS } from "@/lib/world/eldoria-bible"

export interface JournalQuest {
  id: string
  title: string
  kind: "main" | "side"
  status: "active" | "complete"
  objective: string
  objectiveDone: boolean
}

export interface JournalPerson {
  id: string
  name: string
  role: string
  kind: "companion" | "npc"
  detail: string
  factionName: string | null
}

export interface JournalPlace {
  name: string
}

export interface JournalDecision {
  text: string
}

export interface AdventureJournal {
  quests: JournalQuest[]
  people: JournalPerson[]
  places: JournalPlace[]
  decisions: JournalDecision[]
}

function collapseWS(s: string, max: number): string {
  const t = s.replace(/\s+/g, " ").trim()
  if (t.length <= max) return t
  return `${t.slice(0, max - 1).trim()}…`
}

function factionNameFor(id: string | undefined): string | null {
  if (!id) return null
  const f = ELDORIA_FACTIONS.find((x) => x.id === id)
  return f?.name ?? null
}

function questObjective(quest: StoryMemoryQuest): { text: string; done: boolean } {
  if (!quest.objectives?.length) {
    return { text: "The story will name the next step.", done: false }
  }
  const open = quest.objectives.find((o) => !o.done)
  if (open) return { text: open.text, done: false }
  const last = quest.objectives[quest.objectives.length - 1]
  return { text: last.text, done: true }
}

function npcIsMet(npc: StoryMemoryNpc): boolean {
  if (npc.spokeRecently === true) return true
  if (npc.affection !== 0) return true
  const disp = npc.disposition.trim().toLowerCase()
  if (disp !== "curious") return true
  const def = npcDefinitionById(npc.id)
  const region = def?.region?.trim().toLowerCase() ?? ""
  const seen = npc.lastSeen?.trim().toLowerCase() ?? ""
  if (region && seen && seen !== region) return true
  return false
}

function dedupePlaces(names: string[]): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of names) {
    const t = raw.trim()
    if (!t) continue
    const key = t.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out
}

function dedupeFacts(facts: string[]): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  for (const raw of facts) {
    const t = collapseWS(raw, 180)
    if (!t) continue
    const key = t.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)
    out.push(t)
  }
  return out
}

export function buildAdventureJournal(memory: StoryMemory | null | undefined): AdventureJournal {
  if (!memory) {
    return { quests: [], people: [], places: [], decisions: [] }
  }

  const questById = new Map<string, StoryMemoryQuest>()
  for (const q of memory.quests ?? []) {
    if (q.status !== "active" && q.status !== "complete") continue
    if (q.kind !== "main" && q.kind !== "side") continue
    if (!questById.has(q.id)) questById.set(q.id, q)
  }

  const quests: JournalQuest[] = [...questById.values()]
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === "active" ? -1 : 1
      if (a.kind !== b.kind) return a.kind === "main" ? -1 : 1
      return a.title.localeCompare(b.title)
    })
    .map((q) => {
      const obj = questObjective(q)
      return {
        id: q.id,
        title: collapseWS(q.title, 80),
        kind: q.kind,
        status: q.status,
        objective: collapseWS(obj.text, 180),
        objectiveDone: obj.done,
      }
    })

  const people: JournalPerson[] = []
  for (const c of memory.companions ?? []) {
    if (!c.recruited && !c.primary) continue
    people.push({
      id: c.id,
      name: collapseWS(c.name, 60),
      role: collapseWS(c.role, 80),
      kind: "companion",
      detail: "Traveling with you",
      factionName: null,
    })
  }
  for (const n of memory.npcs ?? []) {
    if (!npcIsMet(n)) continue
    const factionId = npcDefinitionById(n.id)?.faction
    people.push({
      id: n.id,
      name: collapseWS(n.name, 60),
      role: collapseWS(n.role, 80),
      kind: "npc",
      detail: collapseWS(n.disposition, 80),
      factionName: factionNameFor(factionId),
    })
  }

  const placeNames = dedupePlaces([...(memory.places ?? [])])
  const sceneWhere = memory.scene?.where?.trim()
  if (sceneWhere) {
    const merged = dedupePlaces([...placeNames, sceneWhere])
    placeNames.length = 0
    placeNames.push(...merged)
  }
  const places = placeNames.map((name) => ({ name: collapseWS(name, 80) }))

  const decisions: JournalDecision[] = []
  for (const f of dedupeFacts(memory.facts ?? [])) {
    decisions.push({ text: f })
  }
  for (const t of memory.threads ?? []) {
    if (t.status !== "resolved") continue
    decisions.push({ text: collapseWS(`${t.title} — resolved`, 180) })
  }
  for (const p of memory.promises ?? []) {
    if (p.status !== "kept" && p.status !== "broken") continue
    decisions.push({ text: collapseWS(`${p.who}: ${p.text} — ${p.status}`, 180) })
  }

  return {
    quests,
    people,
    places,
    decisions: decisions.slice(0, 24),
  }
}
// Keep the private reader view separate from public exports, automatic
// milestone counts and the narrator's own active quest list.
export function buildReaderJournal(memory: StoryMemory | null | undefined, note?: CourtPostscript) {
  const journal = buildAdventureJournal(memory)
  const voyage = memory?.tideglass ? voyageJournal(memory.tideglass, note) : null
  if (voyage) {
    for (const witness of voyage.people) {
      const existing = journal.people.find((person) => person.name.toLowerCase() === witness.name.toLowerCase())
      if (existing) {
        existing.detail += " · Last seen on the voyage · " + witness.whereabouts
      } else {
        journal.people.push({
          id: "voyage-" + witness.name,
          kind: "npc",
          name: witness.name,
          role: witness.role,
          detail: witness.whereabouts,
          factionName: null,
        })
      }
    }
    journal.places = dedupePlaces([...voyage.places, ...journal.places.map((place) => place.name)])
      .map((name) => ({ name }))
    journal.decisions = dedupeFacts([...voyage.outcomes, ...journal.decisions.map((entry) => entry.text)])
      .map((text) => ({ text }))
  }
  const current = memory?.scene?.where?.trim()
  const places = dedupePlaces([
    ...(current ? [placeLabel(current)] : []),
    ...journal.places.map(place => placeLabel(place.name)),
  ]).map(name => ({ name: collapseWS(name, 80) }))
  return { ...journal, places, voyage }
}
