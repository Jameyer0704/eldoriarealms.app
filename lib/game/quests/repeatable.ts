import { readClockDay } from "@/lib/game/quests/world-stub"
import type { QuestDef, QuestProgress, ResetCadence } from "@/lib/game/quests/types"

export function utcDayString(date = new Date()): string {
  return date.toISOString().slice(0, 10)
}

function gameDay(memory: unknown): number {
  const world = (memory as { world?: { clock?: unknown } } | undefined)?.world
  return readClockDay(world?.clock ? world : memory)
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
  memory?: unknown,
): boolean {
  if (!isRepeatableQuest(def) || progress.status !== "complete") return false
  const cadence = questRepeatableCadence(def)
  const max = maxCompletions(def)
  if (max != null && (progress.completionCount ?? 0) >= max) return false
  if (cadence === "daily_utc") {
    const today = utcDayString(now)
    return !!progress.lastCompletedUtcDay && progress.lastCompletedUtcDay < today
  }
  return (
    cadence === "in_game_day" &&
    progress.lastCompletedGameDay != null &&
    progress.lastCompletedGameDay < gameDay(memory)
  )
}

export function shouldExpireInProgressDaily(
  def: QuestDef,
  progress: QuestProgress,
  _memory: unknown,
  now = new Date(),
): boolean {
  if (questRepeatableCadence(def) !== "daily_utc") return false
  if (progress.status !== "active") return false
  return !!progress.lastCompletedUtcDay && progress.lastCompletedUtcDay < utcDayString(now)
}

export function resetRepeatableProgress(
  def: QuestDef,
  progress: QuestProgress,
  turn: number,
): QuestProgress {
  return {
    questId: def.id,
    status: "available",
    currentStepIds: [],
    doneStepIds: [],
    branchChoices: {},
    updatedTurn: turn,
    completionCount: progress.completionCount ?? 1,
  }
}

export function markQuestFailed(
  progress: QuestProgress,
  turn: number,
  hint?: string,
): QuestProgress {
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
  memory?: unknown,
): QuestProgress {
  const base: QuestProgress = {
    ...progress,
    status: "complete",
    currentStepIds: [],
    updatedTurn: turn,
    completionCount: (progress.completionCount ?? 0) + 1,
    lastCompletedTurn: turn,
    ...(questRepeatableCadence(def) === "daily_utc"
      ? { lastCompletedUtcDay: utcDayString(now) }
      : {}),
    ...(questRepeatableCadence(def) === "in_game_day"
      ? { lastCompletedGameDay: gameDay(memory) }
      : {}),
  }
  return base
}
