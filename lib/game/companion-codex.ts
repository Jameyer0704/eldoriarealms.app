import { publicCardLine } from "@/lib/game/hero-card"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"
import {
  milestoneForScore,
  type BondMilestone,
  type StoryMemory,
  type StoryMemoryCompanion,
} from "@/lib/game/story-memory"

export interface CompanionCodexEntry {
  id: string
  name: string
  role: string
  recruited: boolean
  affection: number
  trust: number
  bondTier: BondMilestone
  bondLabel: string
  affectionPercent: number
  trustPercent: number
  moments: string[]
  speakPrompt: string
}

const BOND_LABEL: Record<BondMilestone, string> = {
  none: "New",
  warm: "Warm",
  trust: "Trusted",
  intimacy: "Close",
}

function clampScore(value: number | undefined): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0
  return Math.min(10, Math.max(0, value))
}

function sameName(a: string, b: string): boolean {
  return a.trim().toLowerCase() === b.trim().toLowerCase()
}

function mentionsName(text: string, name: string): boolean {
  const escaped = name.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  if (!escaped) return false
  return new RegExp(`(?:^|[^\\p{L}\\p{N}])${escaped}(?:$|[^\\p{L}\\p{N}])`, "iu").test(text)
}

export function companionSpeakPrompt(name: string, memory: StoryMemory): string {
  const where = publicCardLine(memory.scene?.where ?? "", 60)
  const present = (memory.scene?.present ?? []).some((person) => sameName(person, name))
  if (present && where) {
    const line = `I turn to ${name} in ${where} and ask...`
    if (line.length <= 180) return line
  }
  const companion = memory.companions.find((entry) => sameName(entry.name, name))
  const promised = (memory.promises ?? []).some((promise) => {
    if (promise.status !== "open") return false
    const who = sameName(promise.who, name) || (companion ? sameName(promise.who, companion.id) : false)
    return who && publicCardLine(promise.text, 80)
  })
  if (promised) {
    const line = `I turn to ${name} and ask about our promise...`
    return line.length <= 180 ? line : `I turn to ${name} and ask...`
  }
  return `I turn to ${name} and ask...`
}

function pushMoment(out: string[], seen: Set<string>, raw: string) {
  if (out.length >= 4) return
  const line = publicCardLine(raw, 120)
  if (!line) return
  const key = line.toLowerCase()
  if (seen.has(key)) return
  seen.add(key)
  out.push(line)
}

function momentsFor(memory: StoryMemory, companion: StoryMemoryCompanion): string[] {
  const out: string[] = []
  const seen = new Set<string>()
  const journal = [...(memory.journal ?? [])].reverse()
  for (const entry of journal) {
    const match = entry.subjectId === companion.id || sameName(entry.subjectName, companion.name)
    if (!match) continue
    pushMoment(out, seen, entry.memory)
  }
  for (const promise of memory.promises ?? []) {
    const who = sameName(promise.who, companion.name) || sameName(promise.who, companion.id)
    if (!who) continue
    if (promise.status === "open") pushMoment(out, seen, promise.text)
    if (promise.status === "kept") pushMoment(out, seen, `Kept: ${promise.text}`)
  }
  for (const fact of [...memory.facts].reverse()) {
    if (!mentionsName(fact, companion.name)) continue
    pushMoment(out, seen, fact)
  }
  return out
}

export function buildCompanionCodex(memory: StoryMemory | null | undefined): CompanionCodexEntry[] {
  if (!memory) return []
  const viewed = syncRelationshipJournal(memory)
  const rows = viewed.companions
    .map((companion) => {
      const name = publicCardLine(companion.name, 40)
      if (!name) return null
      const affection = clampScore(companion.affection)
      const trust = clampScore(companion.trust)
      const bondTier = milestoneForScore(affection)
      return {
        id: companion.id,
        name,
        role: publicCardLine(companion.role, 60) ?? "Companion",
        recruited: companion.recruited,
        affection,
        trust,
        bondTier,
        bondLabel: BOND_LABEL[bondTier],
        affectionPercent: Math.round((affection / 10) * 100),
        trustPercent: Math.round((trust / 10) * 100),
        moments: momentsFor(viewed, { ...companion, name }),
        speakPrompt: companionSpeakPrompt(name, viewed),
        primary: companion.primary === true,
      }
    })
    .filter((row): row is NonNullable<typeof row> => row !== null)

  rows.sort((a, b) => {
    if (a.recruited !== b.recruited) return a.recruited ? -1 : 1
    if (a.primary !== b.primary) return a.primary ? -1 : 1
    if (a.affection !== b.affection) return b.affection - a.affection
    if (a.trust !== b.trust) return b.trust - a.trust
    return a.name.localeCompare(b.name)
  })

  return rows.slice(0, 6).map(({ primary: _primary, ...entry }) => entry)
}