import type { StoryMemory, StoryMemoryCompanion, StoryMemoryNpc } from "@/lib/game/story-memory"

export type RelationshipMilestoneKind = "loyalty" | "jealousy" | "rivalry" | "confession"

export interface RelationshipJournalEntry {
  id: string
  subjectId: string
  subjectName: string
  kind: RelationshipMilestoneKind
  title: string
  memory: string
  cue: string
  consumed: boolean
}

export function clampBond(
  previous: number,
  proposed: number,
  maxRise: number,
  maxFall: number,
  cap: number,
  floor = 0,
): number {
  const prev = Number.isFinite(previous) ? Math.trunc(previous) : 0
  const next = Number.isFinite(proposed) ? Math.trunc(proposed) : prev
  const risen = Math.min(prev + maxRise, next)
  const fallen = Math.max(prev - maxFall, risen)
  return Math.max(floor, Math.min(cap, fallen))
}

type BondSubject = {
  id: string
  name: string
  romanceable: boolean
  affection: number
  trust: number
  tension: number
  recruited?: boolean
}

function subjectsFromMemory(memory: StoryMemory): BondSubject[] {
  const companions: BondSubject[] = memory.companions.map((c) => ({
    id: c.id,
    name: c.name,
    romanceable: c.romanceable,
    affection: c.affection,
    trust: c.trust ?? 0,
    tension: c.tension ?? 0,
    recruited: c.recruited,
  }))
  const npcs: BondSubject[] = memory.npcs.map((n) => ({
    id: n.id,
    name: n.name,
    romanceable: n.romanceable,
    affection: n.affection,
    trust: n.trust ?? 0,
    tension: n.tension ?? 0,
  }))
  return [...companions, ...npcs]
}

function otherRomanceableName(memory: StoryMemory, selfId: string): string | null {
  let best: { affection: number; id: string; name: string } | null = null
  for (const s of subjectsFromMemory(memory)) {
    if (s.id === selfId || !s.romanceable || s.affection < 4) continue
    if (!best || s.affection > best.affection || (s.affection === best.affection && s.id < best.id)) {
      best = { affection: s.affection, id: s.id, name: s.name }
    }
  }
  return best?.name ?? null
}

function qualifiesJealousy(memory: StoryMemory, s: BondSubject): string | null {
  if (!s.romanceable || s.tension < 3) return null
  const other = otherRomanceableName(memory, s.id)
  if (!other) return null
  return other
}

function qualifiesRivalry(s: BondSubject, jealousyOther: string | null): boolean {
  return s.tension >= 4 && jealousyOther === null
}

function qualifiesLoyalty(s: BondSubject): boolean {
  if (s.trust < 6) return false
  if ("recruited" in s && s.recruited !== undefined) {
    return s.recruited === true
  }
  return true
}

function qualifiesConfession(s: BondSubject): boolean {
  return s.romanceable && s.affection >= 8 && s.trust >= 5 && s.tension < 3
}

function buildEntry(
  s: BondSubject,
  kind: RelationshipMilestoneKind,
  memory: StoryMemory,
  jealousyOther?: string,
): RelationshipJournalEntry {
  const base = { subjectId: s.id, subjectName: s.name, kind, consumed: false }
  switch (kind) {
    case "loyalty":
      return {
        ...base,
        id: `${s.id}:loyalty`,
        title: "Loyalty",
        memory: `${s.name} steps between you and the danger without being asked.`,
        cue: `LOYALTY ${s.name}: trust ${s.trust}. They put the hero first once this scene. Do not force it.`,
      }
    case "jealousy": {
      const other = jealousyOther ?? "someone else"
      return {
        ...base,
        id: `${s.id}:jealousy`,
        title: "Jealousy",
        memory: `${s.name} goes quiet when ${other} takes your arm.`,
        cue: `JEALOUSY ${s.name}: tension ${s.tension} toward ${other}. One sharp beat, then let the player choose. Do not force it.`,
      }
    }
    case "rivalry":
      return {
        ...base,
        id: `${s.id}:rivalry`,
        title: "Rivalry",
        memory: `${s.name} will not yield the next step to you.`,
        cue: `RIVALRY ${s.name}: tension ${s.tension}. A contest, not a betrayal monologue. Do not force it.`,
      }
    case "confession":
      return {
        ...base,
        id: `${s.id}:confession`,
        title: "Confession",
        memory: "They say your name like a vow, and wait for you to answer.",
        cue: `CONFESSION ${s.name}: affection ${s.affection}, trust ${s.trust}. Offer one romantic beat they can accept or refuse. Do not force it. If the campaign is mature, follow the existing craft settings. If it is not, stay clothed and stop at the vow.`,
      }
    default:
      return {
        ...base,
        id: `${s.id}:${kind}`,
        title: kind,
        memory: "",
        cue: "",
      }
  }
}

function trimJournal(entries: RelationshipJournalEntry[]): RelationshipJournalEntry[] {
  const list = [...entries]
  while (list.length > 24) {
    const dropConsumed = list.findIndex((e) => e.consumed)
    if (dropConsumed >= 0) list.splice(dropConsumed, 1)
    else list.shift()
  }
  return list
}

export function syncRelationshipJournal(memory: StoryMemory): StoryMemory {
  const existing = memory.journal ?? []
  const byId = new Map(existing.map((e) => [e.id, e]))
  const next: RelationshipJournalEntry[] = [...existing]

  for (const s of subjectsFromMemory(memory)) {
    const jealousyOther = qualifiesJealousy(memory, s)
    const kinds: RelationshipMilestoneKind[] = []
    if (qualifiesLoyalty(s)) kinds.push("loyalty")
    if (jealousyOther) kinds.push("jealousy")
    else if (qualifiesRivalry(s, jealousyOther)) kinds.push("rivalry")
    if (qualifiesConfession(s)) kinds.push("confession")

    for (const kind of kinds) {
      const id =
        kind === "jealousy" ? `${s.id}:jealousy` :
        kind === "loyalty" ? `${s.id}:loyalty` :
        kind === "rivalry" ? `${s.id}:rivalry` :
        `${s.id}:confession`
      if (byId.has(id)) continue
      const entry = buildEntry(s, kind, memory, jealousyOther ?? undefined)
      next.push(entry)
      byId.set(id, entry)
    }
  }

  return { ...memory, journal: trimJournal(next) }
}

export function unconsumedRelationshipCues(memory: StoryMemory, limit = 2): string[] {
  const cues = (memory.journal ?? []).filter((e) => !e.consumed).map((e) => e.cue)
  return cues.slice(0, limit)
}

export function consumePresentedCues(before: StoryMemory, after: StoryMemory): StoryMemory {
  const presentedIds = (before.journal ?? [])
    .filter((e) => !e.consumed)
    .slice(0, 2)
    .map((e) => e.id)
  let synced = syncRelationshipJournal(after)
  if (presentedIds.length === 0) return synced
  synced = {
    ...synced,
    journal: (synced.journal ?? []).map((e) =>
      presentedIds.includes(e.id) ? { ...e, consumed: true } : e,
    ),
  }
  return synced
}

export function findBondSubject(
  memory: StoryMemory,
  subjectId: string,
): StoryMemoryCompanion | StoryMemoryNpc | undefined {
  return (
    memory.companions.find((c) => c.id === subjectId) ??
    memory.npcs.find((n) => n.id === subjectId)
  )
}