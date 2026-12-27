import { LEARN_TOOLTIP_IDS, type GuidanceMode, type LearnTooltipId } from "@/lib/game/content/rules-glossary"
import { parseGuidanceMode } from "./guidance"
import { startTutorialProgress } from "./graph"
import {
  LEARN_MEMORY_KEY,
  LEARN_PROGRESS_VERSION,
  LEARN_STORAGE_PREFIX,
  type LearnProgress,
  type LearnTutorialStatus,
} from "./types"
import { RIVERVALE_TUTORIAL_QUEST_ID } from "./quest"

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value)
}

function asTooltipList(raw: unknown): LearnTooltipId[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((id): id is LearnTooltipId =>
    typeof id === "string" && (LEARN_TOOLTIP_IDS as string[]).includes(id),
  )
}

function asStatus(raw: unknown): LearnTutorialStatus {
  if (raw === "active" || raw === "skipped" || raw === "complete" || raw === "offered") return raw
  return "offered"
}

export function defaultLearnProgress(): LearnProgress {
  return {
    version: LEARN_PROGRESS_VERSION,
    tutorialStatus: "offered",
    quest: {
      ...startTutorialProgress(),
      status: "available",
      currentStepIds: [],
    },
    seenTooltips: [],
    dismissedTooltips: [],
    guidance: "balanced",
    glossaryOpened: false,
    controlsSeen: false,
    hintsShown: 0,
  }
}

export function parseLearnProgress(raw: unknown): LearnProgress {
  const fallback = defaultLearnProgress()
  if (!isRecord(raw)) return fallback
  const questRaw = isRecord(raw.quest) ? raw.quest : {}
  const status = asStatus(raw.tutorialStatus)
  const currentStepIds = Array.isArray(questRaw.currentStepIds)
    ? questRaw.currentStepIds.filter((id): id is string => typeof id === "string")
    : fallback.quest.currentStepIds
  const doneStepIds = Array.isArray(questRaw.doneStepIds)
    ? questRaw.doneStepIds.filter((id): id is string => typeof id === "string")
    : []
  return {
    version: LEARN_PROGRESS_VERSION,
    tutorialStatus: status,
    quest: {
      questId: typeof questRaw.questId === "string" ? questRaw.questId : RIVERVALE_TUTORIAL_QUEST_ID,
      status:
        questRaw.status === "available" ||
        questRaw.status === "active" ||
        questRaw.status === "complete" ||
        questRaw.status === "failed" ||
        questRaw.status === "expired"
          ? questRaw.status
          : status === "complete"
            ? "complete"
            : status === "skipped"
              ? "failed"
              : status === "active"
                ? "active"
                : "available",
      currentStepIds,
      doneStepIds,
      branchChoices: isRecord(questRaw.branchChoices)
        ? Object.fromEntries(
            Object.entries(questRaw.branchChoices).filter(
              (entry): entry is [string, string] => typeof entry[1] === "string",
            ),
          )
        : {},
      updatedTurn: typeof questRaw.updatedTurn === "number" ? questRaw.updatedTurn : 0,
      failHint: typeof questRaw.failHint === "string" ? questRaw.failHint : undefined,
    },
    seenTooltips: asTooltipList(raw.seenTooltips),
    dismissedTooltips: asTooltipList(raw.dismissedTooltips),
    guidance: parseGuidanceMode(raw.guidance),
    glossaryOpened: raw.glossaryOpened === true,
    controlsSeen: raw.controlsSeen === true,
    hintsShown: typeof raw.hintsShown === "number" && raw.hintsShown >= 0 ? raw.hintsShown : 0,
  }
}

/** Pure serializer Codex save/load can store under story_memory.learn. */
export function serializeLearnProgress(progress: LearnProgress): LearnProgress {
  return parseLearnProgress(progress)
}

export function readLearnProgressFromMemory(memory: unknown): LearnProgress {
  if (!isRecord(memory)) return defaultLearnProgress()
  return parseLearnProgress(memory[LEARN_MEMORY_KEY])
}

/**
 * Returns a new memory object with learn progress written.
 * Does not touch explore, combat, or the database. Callers that persist
 * whole saves must merge this on a fresh read; LEARN does not write saves.
 */
export function writeLearnProgressToMemory(
  memory: Record<string, unknown>,
  progress: LearnProgress,
): Record<string, unknown> {
  return { ...memory, [LEARN_MEMORY_KEY]: serializeLearnProgress(progress) }
}

export function learnStorageKey(sessionId: string): string {
  return `${LEARN_STORAGE_PREFIX}${sessionId}`
}

export function withGuidance(progress: LearnProgress, guidance: GuidanceMode): LearnProgress {
  return { ...progress, guidance }
}
