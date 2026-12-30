import { normalizeExploreItemId } from "@/lib/game/explore/explore-item-ids"
import { ROMANCE_STAGE_ORDER } from "@/lib/world/cast/types"
import { questStepFlagKeys } from "@/lib/game/explore/quest-step-flags"
import { syncRelationshipRevealFlags } from "@/lib/game/location-reveal-flags"
import type { StoryMemory } from "@/lib/game/story-memory"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { readWorldClock, type TimeOfDay } from "@/lib/game/world-clock"
import type { ExploreCondition, ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"

export type ConditionContext = {
  time: TimeOfDay
  allowMature: boolean
  questFlags: Record<string, boolean | string | number>
  questProgress?: Record<string, string | string[]>
  inventoryItemIds: Set<string>
  bondStages: Record<string, string>
}

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

/** Quest flags may be stored as a map or a string array (legacy). */
export function questFlagsFromMemory(memory: unknown): Record<string, boolean | string | number> {
  if (!isRecord(memory)) return {}
  const raw = memory.questFlags
  if (Array.isArray(raw)) {
    const out: Record<string, true> = {}
    for (const flag of raw) if (typeof flag === "string" && flag) out[flag] = true
    return out
  }
  if (!isRecord(raw)) return {}
  const out: Record<string, boolean | string | number> = {}
  for (const [k, v] of Object.entries(raw)) {
    if (v === false || v === null || v === undefined) continue
    if (typeof v === "boolean" || typeof v === "string" || typeof v === "number") out[k] = v
    else if (v) out[k] = true
  }
  return out
}

/** Read gates without changing the player's quest or inventory records. */
export function conditionsForLocation(
  scene: ExploreScene | null,
  memory: Record<string, unknown> | null | undefined,
  allowMature: boolean,
): ConditionContext {
  const gatedMemory =
    memory && typeof memory === "object" && Array.isArray((memory as { npcs?: unknown }).npcs)
      ? syncRelationshipRevealFlags(memory as unknown as StoryMemory)
      : memory
  const questFlags = questFlagsFromMemory(gatedMemory)
  const questProgress: NonNullable<ConditionContext["questProgress"]> = {}
  for (const progress of readQuestProgress(memory)) {
    if (progress.status === "active") questProgress[progress.questId] = progress.currentStepIds
  }
  if (isRecord(memory?.questProgress)) {
    for (const [id, step] of Object.entries(memory.questProgress)) {
      if (typeof step === "string") questProgress[id] = step
    }
  }
  const inventoryItemIds = new Set<string>()
  if (Array.isArray(memory?.heldItemIds)) {
    for (const id of memory.heldItemIds)
      if (typeof id === "string") inventoryItemIds.add(normalizeExploreItemId(id))
  }
  const bondStages: Record<string, string> = {}
  for (const cast of [memory?.companions, memory?.npcs]) {
    if (!Array.isArray(cast)) continue
    for (const row of cast) {
      if (isRecord(row) && typeof row.id === "string" && typeof row.stage === "string") {
        bondStages[row.id.replaceAll("_", "-")] = row.stage
      }
    }
  }

  // The radial endpoint accepts flags and the local satchel. Project active
  // steps and held keys onto the equivalent gate names for this view only.
  for (const [id, steps] of Object.entries(questProgress)) {
    for (const step of typeof steps === "string" ? [steps] : steps) {
      for (const key of questStepFlagKeys(id, step)) questFlags[key] = true
    }
  }
  for (const { unlock } of scene?.exits ?? []) {
    if (
      unlock &&
      "item_id" in unlock &&
      unlock.flag &&
      inventoryItemIds.has(normalizeExploreItemId(unlock.item_id))
    ) {
      questFlags[unlock.flag] = true
    }
  }
  return {
    time: readWorldClock(memory).time,
    allowMature,
    questFlags,
    questProgress,
    inventoryItemIds,
    bondStages,
  }
}

/** Authored conditions use dashes; saved quest and flag ids use underscores. */
const normalizeConditionId = (id: string) => id.replaceAll("-", "_")

function conditionFlag(
  flags: ConditionContext["questFlags"],
  flag: string,
): ConditionContext["questFlags"][string] | undefined {
  const exact = flags[flag]
  if (exact != null) return exact
  const wanted = normalizeConditionId(flag)
  const entries = Object.entries(flags).filter(([id]) => normalizeConditionId(id) === wanted)
  return entries.find(([, value]) => Boolean(value))?.[1] ?? entries[0]?.[1]
}

export function evaluateCondition(
  cond: ExploreCondition | undefined,
  ctx: ConditionContext,
): boolean {
  if (!cond) return true

  if (cond.not && evaluateCondition(cond.not, ctx)) return false
  if (cond.any && !cond.any.some((child) => evaluateCondition(child, ctx))) return false
  if (cond.all && !cond.all.every((child) => evaluateCondition(child, ctx))) return false

  if (cond.flag !== undefined) {
    // Flag lists only store true values. Missing flags are false for lockedWhen.
    const got = conditionFlag(ctx.questFlags, cond.flag) ?? false
    if (cond.flagValue === undefined ? !got : got !== cond.flagValue) return false
  }

  if (cond.time?.length) {
    if (!cond.time.includes(ctx.time)) return false
  }

  if (cond.questStep) {
    const { questId, stepId } = cond.questStep
    const wantedQuest = normalizeConditionId(questId)
    const wantedStep = normalizeConditionId(stepId)
    const sameStep = (id: string) => normalizeConditionId(id) === wantedStep
    const active = Object.entries(ctx.questProgress ?? {}).some(([id, current]) => {
      if (normalizeConditionId(id) !== wantedQuest) return false
      return Array.isArray(current) ? current.some(sameStep) : sameStep(current)
    })
    if (
      !active &&
      (ctx.questProgress || !conditionFlag(ctx.questFlags, `${questId}:${stepId}`))
    )
      return false
  }

  if (cond.hasItem) {
    const key = normalizeExploreItemId(cond.hasItem)
    if (![...ctx.inventoryItemIds].some((id) => normalizeExploreItemId(id) === key)) return false
  }

  if (cond.bondMin) {
    const { npcId, stage: minimum } = cond.bondMin
    const stage = ctx.bondStages[npcId]
    const required = ROMANCE_STAGE_ORDER.findIndex((s) => s === minimum)
    if (required < 0 || ROMANCE_STAGE_ORDER.findIndex((s) => s === stage) < required) return false
  }

  return true
}

export function hotspotVisible(hotspot: ExploreHotspot, ctx: ConditionContext): boolean {
  return evaluateCondition(hotspot.visibleWhen, ctx)
}

export function matureRatingBlocked(
  rating: "pg13" | "mature" | undefined,
  allowMature: boolean,
): boolean {
  return rating === "mature" && !allowMature
}

/** The exit is authoritative even if an overlay or an older pack omits visibleWhen. */
function exitRevealed(exit: ExploreScene["exits"][number], ctx: ConditionContext): boolean {
  const { unlock, revealFlag } = exit
  if (revealFlag && !conditionFlag(ctx.questFlags, revealFlag)) return false
  if (!unlock) return true
  if ("item_id" in unlock) {
    return (
      evaluateCondition({ hasItem: unlock.item_id }, ctx) ||
      Boolean(unlock.flag && conditionFlag(ctx.questFlags, unlock.flag)) ||
      Boolean(
        unlock.also_quest_step && evaluateCondition({ questStep: unlock.also_quest_step }, ctx),
      )
    )
  }
  if ("quest_id" in unlock) {
    return evaluateCondition(
      { questStep: { questId: unlock.quest_id, stepId: unlock.step_id } },
      ctx,
    )
  }
  // The Cove's saved reveal flag already records the result of its relationship rule.
  return (
    Boolean(revealFlag) ||
    evaluateCondition({ bondMin: { npcId: unlock.npc_id, stage: unlock.min_stage } }, ctx)
  )
}

export function filterHotspotsForView(
  scene: ExploreScene,
  ctx: ConditionContext,
): ExploreHotspot[] {
  if (matureRatingBlocked(scene.rating, ctx.allowMature)) return []

  return scene.hotspots.filter((h) => {
    if (matureRatingBlocked(h.rating, ctx.allowMature)) return false
    const spawn = scene.npcSpawns.find((actor) => actor.hotspotId === h.id)
    if (spawn && !evaluateCondition(spawn.visibleWhen, ctx)) return false
    if (spawn?.schedule && !spawn.schedule[ctx.time]) return false
    const exit = h.type === "door" && scene.exits.find((e) => e.hotspotId === h.id)
    return (!exit || exitRevealed(exit, ctx)) && hotspotVisible(h, ctx)
  })
}
