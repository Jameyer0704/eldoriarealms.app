import type { QuestProgress } from "@/lib/game/quests/types"
import type { RumourHeard } from "@/lib/game/rumours/types"
import type { StoryBeatRecord } from "@/lib/game/story-beats/types"

function asRecord(memory: unknown): Record<string, unknown> {
  if (memory && typeof memory === "object") return memory as Record<string, unknown>
  return {}
}

function parseProgressList(raw: unknown): QuestProgress[] {
  if (!Array.isArray(raw)) return []
  const out: QuestProgress[] = []
  for (const row of raw) {
    if (!row || typeof row !== "object") continue
    const o = row as Record<string, unknown>
    const questId = o.questId
    const status = o.status
    if (typeof questId !== "string" || !questId) continue
    if (
      status !== "available" &&
      status !== "active" &&
      status !== "complete" &&
      status !== "failed" &&
      status !== "expired"
    ) {
      continue
    }
    const currentStepIds = Array.isArray(o.currentStepIds)
      ? o.currentStepIds.filter((x): x is string => typeof x === "string")
      : []
    const doneStepIds = Array.isArray(o.doneStepIds)
      ? o.doneStepIds.filter((x): x is string => typeof x === "string")
      : []
    const branchChoices: Record<string, string> = {}
    if (o.branchChoices && typeof o.branchChoices === "object") {
      for (const [k, v] of Object.entries(o.branchChoices as Record<string, unknown>)) {
        if (typeof v === "string") branchChoices[k] = v
      }
    }
    const updatedTurn = typeof o.updatedTurn === "number" ? o.updatedTurn : 0
    out.push({
      questId,
      status,
      currentStepIds,
      doneStepIds,
      branchChoices,
      updatedTurn,
      ...(typeof o.failHint === "string" ? { failHint: o.failHint } : {}),
      ...(typeof o.completionCount === "number" ? { completionCount: o.completionCount } : {}),
      ...(typeof o.lastCompletedTurn === "number"
        ? { lastCompletedTurn: o.lastCompletedTurn }
        : {}),
      ...(typeof o.lastCompletedUtcDay === "string"
        ? { lastCompletedUtcDay: o.lastCompletedUtcDay }
        : {}),
    })
  }
  return out
}

export function readQuestProgress(memory: unknown): QuestProgress[] {
  return parseProgressList(asRecord(memory).questProgress)
}

export function writeQuestProgress(memory: unknown, list: QuestProgress[]): Record<string, unknown> {
  return { ...asRecord(memory), questProgress: list }
}

export function readQuestFlags(memory: unknown): string[] {
  const raw = asRecord(memory).questFlags
  if (!Array.isArray(raw)) return []
  return raw.filter((f): f is string => typeof f === "string")
}

export function writeQuestFlags(memory: unknown, flags: string[]): Record<string, unknown> {
  const uniq = [...new Set(flags)]
  return { ...asRecord(memory), questFlags: uniq }
}

export function readRumours(memory: unknown): RumourHeard[] {
  const raw = asRecord(memory).rumours
  if (!Array.isArray(raw)) return []
  const out: RumourHeard[] = []
  for (const row of raw) {
    if (!row || typeof row !== "object") continue
    const o = row as Record<string, unknown>
    if (typeof o.id !== "string") continue
    out.push({
      id: o.id,
      heardTurn: typeof o.heardTurn === "number" ? o.heardTurn : 0,
      source: typeof o.source === "string" ? o.source : "",
    })
  }
  return out.slice(0, 12)
}

export function writeRumours(memory: unknown, rumours: RumourHeard[]): Record<string, unknown> {
  return { ...asRecord(memory), rumours: rumours.slice(0, 12) }
}

export function readStoryBeats(memory: unknown): StoryBeatRecord[] {
  const raw = asRecord(memory).storyBeats
  if (!Array.isArray(raw)) return []
  const out: StoryBeatRecord[] = []
  for (const row of raw) {
    if (!row || typeof row !== "object") continue
    const o = row as Record<string, unknown>
    if (typeof o.id !== "string") continue
    out.push({
      id: o.id,
      turn: typeof o.turn === "number" ? o.turn : 0,
      title: typeof o.title === "string" ? o.title : "",
      text: typeof o.text === "string" ? o.text : "",
    })
  }
  return out.slice(0, 16)
}

export function writeStoryBeats(
  memory: unknown,
  beats: StoryBeatRecord[],
): Record<string, unknown> {
  return { ...asRecord(memory), storyBeats: beats.slice(0, 16) }
}

export function readTrackedQuestId(memory: unknown): string | undefined {
  const id = asRecord(memory).trackedQuestId
  return typeof id === "string" && id ? id : undefined
}

export function setTrackedQuestId(memory: unknown, questId: string | null): Record<string, unknown> {
  const base = asRecord(memory)
  if (!questId) {
    const { trackedQuestId: _drop, ...rest } = base
    return rest
  }
  return { ...base, trackedQuestId: questId }
}