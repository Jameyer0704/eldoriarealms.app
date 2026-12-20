import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { resolveExploreBoardLocationId } from "@/lib/game/explore/board-location"
import { pendingTravelDestinationId } from "@/lib/game/explore/sync-board-scene"
import { locationById } from "@/lib/game/locations"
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

function prose(message: string): string {
  return decodeNarrationMessage(message).narration.replace(/\[CHOICES\][\s\S]*$/i, "").trim()
}

function firstSentence(message: string): string {
  const clean = prose(message)
  const sentence = clean.split(/(?<=[.!?])\s/)[0] ?? clean
  return clip(sentence, 140)
}

function stripPlayerAction(message: string): string {
  return clip(message.replace(/^\*\*[^*]{0,80}:\*\*\s*/, ""), 140)
}

function labelForLocationId(id: string): string {
  try {
    const record = locationById(id as never)
    return placeLabel(record.stop ?? record.name)
  } catch {
    return placeLabel(id)
  }
}

function locationLine(input: ChapterRecapInput): string {
  const current = input.currentLocation?.trim()
  if (current) return `You are in ${clip(placeLabel(current), 80)}.`

  const memoryRecord = input.memory as (StoryMemory & { world?: { currentLocationId?: string } }) | null
  const focused = input.players.find((player) => player.id === input.focusPlayerId)
  const fromPlayer = focused?.location?.trim() ?? ""

  const pending = memoryRecord ? pendingTravelDestinationId(memoryRecord as never) : undefined
  if (pending) {
    return `You are heading to ${clip(labelForLocationId(pending), 80)}.`
  }

  const boardId = resolveExploreBoardLocationId(memoryRecord as never, fromPlayer)
  if (boardId) {
    return `You are in ${clip(labelForLocationId(boardId), 80)}.`
  }

  const scene = input.memory?.scene?.where?.trim() ?? ""
  if (scene) return `You are in ${clip(scene, 80)}.`
  const places = input.memory?.places ?? []
  for (let i = places.length - 1; i >= 0; i -= 1) {
    const place = places[i]?.trim() ?? ""
    if (place) return `You are in ${clip(place, 80)}.`
  }
  if (fromPlayer) return `You are in ${clip(fromPlayer, 80)}.`
  return "You are on a road the story has not named."
}

function questLine(memory: StoryMemory): string | null {
  const active = memory.quests.filter(
    (quest) => quest.status === "active" && (quest.kind === "main" || quest.kind === "side"),
  )
  active.sort((a, b) => {
    if (a.kind !== b.kind) return a.kind === "main" ? -1 : 1
    return a.title.localeCompare(b.title)
  })
  const quest = active[0]
  if (!quest) return null
  const open = quest.objectives.find((objective) => !objective.done) ?? quest.objectives[quest.objectives.length - 1]
  const objective = open?.text?.trim() ? clip(open.text, 180) : "The story will name the next step."
  return `Still open: ${clip(quest.title, 80)}. ${objective}`
}

function turningPoint(input: ChapterRecapInput): string {
  const memory = input.memory
  const threads = memory?.threads ?? []
  for (let i = threads.length - 1; i >= 0; i -= 1) {
    const thread = threads[i]
    if (thread?.status === "resolved" && thread.title.trim()) {
      return `${clip(thread.title, 80)} is settled.`
    }
  }
  const promises = memory?.promises ?? []
  for (let i = promises.length - 1; i >= 0; i -= 1) {
    const promise = promises[i]
    if ((promise?.status === "kept" || promise?.status === "broken") && promise.text.trim()) {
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

function topCompanion(memory: StoryMemory | null): StoryMemoryCompanion | undefined {
  const companions = (memory?.companions ?? []).filter(
    (companion) => companion.recruited || companion.primary || companion.affection > 0,
  )
  companions.sort((a, b) => {
    if (b.affection !== a.affection) return b.affection - a.affection
    if (Boolean(b.primary) !== Boolean(a.primary)) return b.primary ? 1 : -1
    return a.name.localeCompare(b.name)
  })
  return companions[0]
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
  const companion = topCompanion(input.memory)
  const choice = lastChoice(input)
  const company = companion
    ? companionSentence(companion)
    : "No companion has taken the road with you yet."
  return {
    where: locationLine(input),
    unfinished: (input.memory && questLine(input.memory)) || turningPoint(input),
    company: choice ? `${company} You last chose: ${choice}.` : company,
  }
}

export function chapterRecapTurnCount(events: { event_type: string }[]): number {
  return countPlayerActions(events)
}