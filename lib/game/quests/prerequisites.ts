import { readChapterIndex, readWorldFlags } from "@/lib/game/quests/main-story"
import { readQuestProgress, readRumours } from "@/lib/game/quests/progress"
import type { QuestDef, QuestPrerequisite, QuestProgress } from "@/lib/game/quests/types"

export interface PrerequisiteContext {
  memory: unknown
  worldFlags: string[]
  questProgress: QuestProgress[]
  heardRumourIds: string[]
  chapterIndex: number
  regionIdsUnlocked: string[]
}

export function buildPrerequisiteContext(memory: unknown): PrerequisiteContext {
  const progress = readQuestProgress(memory)
  const rumours = readRumours(memory)
  const worldFlags = [
    ...new Set([...readWorldFlags(memory), ...readQuestFlagsFromMemory(memory)]),
  ]
  return {
    memory,
    worldFlags,
    questProgress: progress,
    heardRumourIds: rumours.map((r) => r.id),
    chapterIndex: readChapterIndex(memory),
    regionIdsUnlocked: readUnlockedRegions(memory, worldFlags),
  }
}

function readQuestFlagsFromMemory(memory: unknown): string[] {
  if (!memory || typeof memory !== "object") return []
  const raw = (memory as Record<string, unknown>).questFlags
  if (!Array.isArray(raw)) return []
  return raw.filter((f): f is string => typeof f === "string")
}

function readUnlockedRegions(memory: unknown, flags: string[]): string[] {
  const regions = new Set<string>(["harbor_estuary"])
  if (!memory || typeof memory !== "object") return [...regions]
  const world = (memory as Record<string, unknown>).world
  if (world && typeof world === "object") {
    const unlocked = (world as { unlockedRegionIds?: unknown }).unlockedRegionIds
    if (Array.isArray(unlocked)) {
      for (const id of unlocked) {
        if (typeof id === "string") regions.add(id)
      }
    }
  }
  const unlockFlags: Record<string, string> = {
    unlock_rivervale: "rivervale",
    unlock_llerivalen: "llerivalen",
    unlock_silvergale: "silvergale",
    unlock_frosthold: "frosthold",
    unlock_emberforge: "emberforge",
    unlock_silkwood: "silkwood",
    unlock_ashbound: "ashbound_marches",
  }
  for (const [flag, region] of Object.entries(unlockFlags)) {
    if (flags.includes(flag)) regions.add(region)
  }
  return [...regions]
}

function questIsComplete(progress: QuestProgress[], questId: string): boolean {
  const row = progress.find((p) => p.questId === questId)
  return row?.status === "complete"
}

export function evaluatePrerequisite(
  prereq: QuestPrerequisite,
  ctx: PrerequisiteContext,
): boolean {
  switch (prereq.type) {
    case "chapter_min":
      return ctx.chapterIndex >= prereq.chapter
    case "quest_complete":
      return questIsComplete(ctx.questProgress, prereq.questId)
    case "flag":
      return ctx.worldFlags.includes(prereq.flag)
    case "rumour":
      return ctx.heardRumourIds.includes(prereq.rumourId)
    case "region":
      return ctx.regionIdsUnlocked.includes(prereq.regionId)
    case "boss_defeated":
      return ctx.worldFlags.includes(prereq.bossFlag)
    default:
      return false
  }
}

export function evaluatePrerequisites(
  prerequisites: QuestPrerequisite[] | undefined,
  ctx: PrerequisiteContext,
): boolean {
  if (!prerequisites?.length) return true
  return prerequisites.every((p) => evaluatePrerequisite(p, ctx))
}

/** Library metadata + optional extended prerequisites on the quest definition. */
export function questLibraryPrerequisitesMet(def: QuestDef, ctx: PrerequisiteContext): boolean {
  if (def.chapterMin != null && ctx.chapterIndex < def.chapterMin) return false
  if (def.regionId && !ctx.regionIdsUnlocked.includes(def.regionId)) return false
  return evaluatePrerequisites(def.prerequisites, ctx)
}

export function questStartEligible(
  def: QuestDef,
  ctx: PrerequisiteContext,
  baseStartConditionMet: boolean,
): boolean {
  if (!baseStartConditionMet) return false
  return questLibraryPrerequisitesMet(def, ctx)
}