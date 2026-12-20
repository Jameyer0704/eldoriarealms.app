import { readClockDay } from "@/lib/game/quests/world-stub"
import type { QuestDef, QuestProgress, ResetCadence } from "@/lib/game/quests/types"

export function utcDayString(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

export function questRepeatableCadence(def: QuestDef): ResetCadence {
  return def.repeatable?.cadence ?? "none"
}

export function isRepeatableQuest(def: QuestDef): boolean {
  return questRepeatableCadence(def) !== "none"
}

export function maxCompletions(def: QuestDef): number | undefined {
  return def.repeatable?.maxCompletions
}

/** Whether a completed repeatable quest should reset for another run. */
export function shouldResetRepeatableQuest(
  def: QuestDef,
  progress: QuestProgress,
  now = new Date(),
): boolean {
  if (!isRepeatableQuest(def) || progress.status !== "complete") return false
  const cadence = questRepeatableCadence(def)
  const max = maxCompletions(def)
  if (max != null && (progress.completionCount ?? 0) >= max) return false
  if (cadence === "daily_utc") {
    const today = utcDayString(now)
    return progress.lastCompletedUtcDay !== today
  }
  return false
}

export function shouldExpireInProgressDaily(
  def: QuestDef,
  progress: QuestProgress,
  memory: unknown,
  now = new Date(),
): boolean {
  if (questRepeatableCadence(def) !== "daily_utc") return false
  if (progress.status !== "active" && progress.status !== "available") return false
  const today = utcDayString(now)
  if (progress.lastCompletedUtcDay && progress.lastCompletedUtcDay !== today) return true
  const startedDay = progress.updatedTurn ? undefined : undefined
  void startedDay
  void readClockDay(memory)
  return false
}

export function resetRepeatableProgress(
  def: QuestDef,
  progress: QuestProgress,
  turn: number,
  now = new Date(),
): QuestProgress {
  const completions = (progress.completionCount ?? 0) + 1
  return {
    questId: def.id,
    status: "available",
    currentStepIds: [],
    doneStepIds: [],
    branchChoices: {},
    updatedTurn: turn,
    completionCount: completions,
    lastCompletedTurn: progress.updatedTurn,
    lastCompletedUtcDay: utcDayString(now),
  }
}

export function markQuestFailed(progress: QuestProgress, turn: number, hint?: string): QuestProgress {
  return {
    ...progress,
    status: "failed",
    updatedTurn: turn,
    ...(hint ? { failHint: hint } : {}),
  }
}

export function markQuestExpired(progress: QuestProgress, turn: number): QuestProgress {
  return {
    ...progress,
    status: "expired",
    currentStepIds: [],
    updatedTurn: turn,
  }
}

export function onQuestCompleted(
  progress: QuestProgress,
  def: QuestDef,
  turn: number,
  now = new Date(),
): QuestProgress {
  const base: QuestProgress = {
    ...progress,
    status: "complete",
    currentStepIds: [],
    updatedTurn: turn,
    completionCount: (progress.completionCount ?? 0) + 1,
    lastCompletedTurn: turn,
    ...(isRepeatableQuest(def) ? { lastCompletedUtcDay: utcDayString(now) } : {}),
  }
  return base
}