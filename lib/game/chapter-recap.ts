import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { placeLabel } from "@/lib/game/place-label"
import { countPlayerActions } from "@/lib/game/save-story"
import { milestoneForScore, type StoryMemory, type StoryMemoryCompanion } from "@/lib/game/story-memory"

export const CHAPTER_RECAP_MIN_TURNS = 4

export interface ChapterRecap {
  where: string
  unfinished: string
  company: string
}

export interface ChapterRecapPlayer {
  id: string
  character_name: string | null
  location: string | null
}

export interface ChapterRecapEvent {
  event_type: string
  message: string
  player_id: string | null
}

export interface ChapterRecapInput {
  memory: StoryMemory | null
  players: ChapterRecapPlayer[]
  events: ChapterRecapEvent[]
  focusPlayerId?: string
  /** Board header location. When set, the recap names the same place. */
  currentLocation?: string | null
}

export function shouldShowChapterRecap(input: { turnCount: number; dismissed: boolean }): boolean {
  return !input.dismissed && input.turnCount >= CHAPTER_RECAP_MIN_TURNS
}

function clip(value: string, max: number): string {
  const text = value.replace(/\s+/g, " ").trim()
  if (text.length <= max) return text
  return `${text.slice(0, max - 1).trim()}…`
}

function stripMarkdown(value: string): string {
  return value
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
}

function prose(message: string): string {
  return stripMarkdown(
    decodeNarrationMessage(message).narration.replace(/\[CHOICES\][\s\S]*$/i, "").trim(),
  )
}

function firstSentence(message: string): string {
  const clean = prose(message)
  const sentence = clean.split(/(?<=[.!?])\s/)[0] ?? clean
  return clip(sentence, 140)
}

function stripPlayerAction(message: string): string {
  return clip(stripMarkdown(message.replace(/^\*\*[^*]{0,80}:\*\*\s*/, "")), 140)
}

function eventBlob(events: ChapterRecapEvent[]): string {
  return events.map((event) => prose(event.message) + " " + stripPlayerAction(event.message)).join("\n")
}

function mentions(haystack: string, needle: string): boolean {
  const name = needle.trim()
  if (!name) return false
  return haystack.toLowerCase().includes(name.toLowerCase())
}

function locationLine(input: ChapterRecapInput): string {
  const current = input.currentLocation?.trim()
  if (current) return `You are in ${clip(placeLabel(current), 80)}.`

  const focused = input.players.find((player) => player.id === input.focusPlayerId)
  const fromPlayer = focused?.location?.trim() ?? ""
  const log = eventBlob(input.events)

  if (fromPlayer) {
    return `You are in ${clip(placeLabel(fromPlayer), 80)}.`
  }

  const scene = input.memory?.scene?.where?.trim() ?? ""
  if (scene && mentions(log, placeLabel(scene))) {
    return `You are in ${clip(placeLabel(scene), 80)}.`
  }
  if (scene && mentions(log, scene)) {
    return `You are in ${clip(placeLabel(scene), 80)}.`
  }

  for (let i = input.events.length - 1; i >= 0; i -= 1) {
    const event = input.events[i]
    if (event?.event_type !== "narration") continue
    const sentence = firstSentence(event.message)
    const named = sentence.match(
      /\b(?:Harbor Docks|Lantern Quay|Tide Observatory|Rivervale|The Briarwood)\b/,
    )
    if (named?.[0]) return `You are in ${clip(placeLabel(named[0]), 80)}.`
  }

  return "You are on a road the story has not named."
}

function questLine(memory: StoryMemory, log: string): string | null {
  const active = memory.quests.filter(
    (quest) => quest.status === "active" && (quest.kind === "main" || quest.kind === "side"),
  )
  active.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "main" ? -1 : 1
    return a.title.localeCompare(b.title)
  })
  const quest = active.find(
    (row) =>
      mentions(log, row.title) ||
      row.objectives.some((objective) => objective.text && mentions(log, objective.text)),
  )
  if (!quest) return null
  const open = quest.objectives.find((objective) => !objective.done) ?? quest.objectives[quest.objectives.length - 1]
  const objective = open?.text?.trim() ? clip(open.text, 180) : "The story will name the next step."
  return `Still open: ${clip(quest.title, 80)}. ${objective}`
}

function turningPoint(input: ChapterRecapInput, log: string): string {
  const memory = input.memory
  const threads = memory?.threads ?? []
  for (let i = threads.length - 1; i >= 0; i -= 1) {
    const thread = threads[i]
    if (thread?.status === "resolved" && thread.title.trim() && mentions(log, thread.title)) {
      return `${clip(thread.title, 80)} is settled.`
    }
  }
  const promises = memory?.promises ?? []
  for (let i = promises.length - 1; i >= 0; i -= 1) {
    const promise = promises[i]
    if (
      (promise?.status === "kept" || promise?.status === "broken") &&
      promise.text.trim() &&
      (mentions(log, promise.who) || mentions(log, promise.text))
    ) {
      return `${clip(promise.who, 40)}: ${clip(promise.text, 120)} — ${promise.status}.`
    }
  }
  for (let i = input.events.length - 1; i >= 0; i -= 1) {
    const event = input.events[i]
    if (event?.event_type !== "narration") continue
    const sentence = firstSentence(event.message)
    if (sentence) return `The last page said: ${sentence}`
  }
  return "The next step is still unwritten."
}

function companionSentence(companion: StoryMemoryCompanion): string {
  const name = clip(companion.name, 60) || "A companion"
  const bond = milestoneForScore(companion.affection)
  if (bond === "intimacy") return `${name} keeps your counsel.`
  if (bond === "trust") return `${name} has started to trust you.`
  if (bond === "warm") return `${name} walks a little closer.`
  return `${name} is still taking your measure.`
}

function topCompanion(memory: StoryMemory | null, log: string): StoryMemoryCompanion | undefined {
  const companions = (memory?.companions ?? []).filter(
    (companion) =>
      (companion.recruited || companion.primary || companion.affection > 0) &&
      mentions(log, companion.name),
  )
  companions.sort((a, b) => {
    if (b.affection !== a.affection) return b.affection - a.affection
    if (Boolean(b.primary) !== Boolean(a.primary)) return b.primary ? 1 : -1
    return a.name.localeCompare(b.name)
  })
  if (companions[0]) return companions[0]

  const npcs = (memory?.npcs ?? []).filter(
    (npc) => npc.name.trim() && mentions(log, npc.name) && (npc.affection > 0 || npc.primary),
  )
  npcs.sort((a, b) => b.affection - a.affection || a.name.localeCompare(b.name))
  const npc = npcs[0]
  if (!npc) return undefined
  return {
    id: npc.id,
    name: npc.name,
    role: npc.role,
    recruited: false,
    affection: npc.affection,
    romanceable: npc.romanceable,
  }
}

function lastChoice(input: ChapterRecapInput): string {
  const mine = input.focusPlayerId
    ? [...input.events]
        .reverse()
        .find((event) => event.event_type === "player_action" && event.player_id === input.focusPlayerId)
    : undefined
  const any = [...input.events].reverse().find((event) => event.event_type === "player_action")
  const message = mine?.message ?? any?.message ?? ""
  return stripPlayerAction(message)
}

export function buildChapterRecap(input: ChapterRecapInput): ChapterRecap {
  const log = eventBlob(input.events)
  const companion = topCompanion(input.memory, log)
  const choice = lastChoice(input)
  const company = companion
    ? companionSentence(companion)
    : "No companion has taken the road with you yet."
  const chosen = choice && !/[.!?…]$/.test(choice) ? `${choice}.` : choice
  return {
    where: locationLine(input),
    unfinished: (input.memory && questLine(input.memory, log)) || turningPoint(input, log),
    company: chosen ? `${company} You last chose: ${chosen}` : company,
  }
}

export function chapterRecapTurnCount(events: { event_type: string }[]): number {
  return countPlayerActions(events)
}
