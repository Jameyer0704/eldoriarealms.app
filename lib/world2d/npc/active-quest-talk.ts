import "server-only"
import { evaluateQuestTurn } from "@/lib/game/quests/evaluate"
import { maintainQuestLibrary } from "@/lib/game/quests/library-engine"
import type { QuestPack } from "@/lib/game/quests/pack"
import { buildPrerequisiteContext, questStartEligible } from "@/lib/game/quests/prerequisites"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { canonicalQuestLocationId } from "@/lib/game/quests/world-stub"
import type { QuestCatalog } from "@/lib/game/quests/library-engine"
import { questDefById } from "@/lib/game/quests/authored"
import type { QuestDef, StepCondition } from "@/lib/game/quests/types"
import { canonicalQuestId } from "@/lib/game/quests/quest-ids"
import { talkDialogueNpcId, talkList, talkRecord } from "./dialogue-request"

const normalize = (id: string) => id.replaceAll("-", "_")

/** Current active steps need the normal narrator turn to credit the selected NPC. */
export function activeQuestStepInvolvesNpc(
  npcId: string,
  memory: unknown,
  pack: Pick<QuestCatalog, "defById">,
): boolean {
  const wanted = talkDialogueNpcId(npcId)
  if (!wanted) return false
  const matches = (id: unknown) => typeof id === "string" && talkDialogueNpcId(id) === wanted

  function condition(cond: StepCondition | undefined): boolean {
    if (!cond) return false
    if (cond.type === "any") return cond.conditions.some(condition)
    return (
      (cond.type === "talk" || cond.type === "give_item" || cond.type === "bond") &&
      matches(cond.npcId)
    )
  }

  function definitions(id: string): QuestDef[] {
    const normal = normalize(id)
    const found = [
      pack.defById(id),
      pack.defById(normal),
      normal === "q_names_that_fade" ? pack.defById("q-harbor-names-that-fade") : undefined,
      questDefById(id),
      questDefById(normal),
      questDefById(canonicalQuestId(normal)),
    ].filter((def): def is QuestDef => Boolean(def))
    return found
  }

  function involves(questId: unknown, stepIds: unknown[]): boolean {
    if (typeof questId !== "string") return false
    const current = new Set(
      stepIds.filter((id): id is string => typeof id === "string").map(normalize),
    )
    return definitions(questId).some((def) =>
      def.steps.some(
        (step) =>
          current.has(normalize(step.id)) &&
          (condition(step.completeWhen) || (step.npcIds ?? []).some(matches)),
      ),
    )
  }

  const root = talkRecord(memory)
  const progress = talkList(root.questProgress).map(talkRecord)
  if (
    progress.some(
      (row) => row.status === "active" && involves(row.questId, talkList(row.currentStepIds)),
    )
  )
    return true

  // Older saves may have only the journal.
  const recorded = new Set(
    progress
      .map((row) => row.questId)
      .filter((id): id is string => typeof id === "string")
      .map((id) => canonicalQuestId(normalize(id))),
  )
  return talkList(root.quests)
    .map(talkRecord)
    .some((quest) => {
      if (quest.status !== "active" || typeof quest.id !== "string") return false
      if (recorded.has(canonicalQuestId(normalize(quest.id)))) return false
      const pending = talkList(quest.objectives)
        .map(talkRecord)
        .filter((objective) => objective.done !== true)
        .map((objective) => objective.id)
      return involves(quest.id, pending)
    })
}

export interface QuestStartContext {
  locationId: string
  regionId?: string
  timeOfDay?: string
  givers: ReadonlyMap<string, string>
}

/** Unsaved dry run: does this conversation offer or start an eligible quest here? */
export function questStartInvolvesNpc(
  npcId: string,
  memory: unknown,
  pack: QuestCatalog,
  context: QuestStartContext,
): boolean {
  const wanted = talkDialogueNpcId(npcId)
  if (!wanted) return false
  const sameNpc = (id: unknown) => typeof id === "string" && talkDialogueNpcId(id) === wanted
  const here = canonicalQuestLocationId(context.locationId)
  if (!here) return false
  const region = context.regionId ? normalize(context.regionId) : undefined
  const currentRegion = region === "ashbound" ? "ashbound_marches" : region

  function startsWithNpc(cond: StepCondition | "campaign_start"): boolean {
    if (cond === "campaign_start") return false
    if (cond.type === "any") return cond.conditions.some(startsWithNpc)
    return (
      (cond.type === "talk" || cond.type === "give_item" || cond.type === "bond") &&
      sameNpc(cond.npcId)
    )
  }
  function visited(cond: StepCondition | "campaign_start"): string[] {
    if (cond === "campaign_start") return []
    if (cond.type === "any") return cond.conditions.flatMap(visited)
    return cond.type === "visit" ? [cond.locationId] : []
  }

  const candidates = pack.defs.filter((def) => {
    if (!sameNpc(context.givers.get(def.id)) && !startsWithNpc(def.startWhen)) return false
    const startLocations = visited(def.startWhen)
    const first = def.steps.find((step) => step.id === def.startStepId)
    const locations = startLocations.length
      ? startLocations
      : first?.locationId
        ? [first.locationId]
        : []
    if (locations.length)
      return locations.some((location) => canonicalQuestLocationId(location) === here)
    return !def.regionId || def.regionId === currentRegion
  })
  if (!candidates.length) return false

  const raw = talkRecord(structuredClone(memory ?? {}))
  const questId = (value: string) => {
    const normal = normalize(value)
    return (
      pack.defById(value)?.id ??
      pack.defById(normal)?.id ??
      (normal === "q_names_that_fade" ? pack.defById("q-harbor-names-that-fade")?.id : undefined) ??
      normal
    )
  }
  const progress = readQuestProgress(raw).map((row) => ({
    ...row,
    questId: questId(row.questId),
    currentStepIds: row.currentStepIds.map(normalize),
    doneStepIds: row.doneStepIds.map(normalize),
  }))
  for (const value of talkList(raw.quests)) {
    const quest = talkRecord(value)
    if (typeof quest.id !== "string") continue
    const id = questId(quest.id)
    if (progress.some((row) => row.questId === id)) continue
    progress.push(
      ...readQuestProgress({
        questProgress: [{ questId: id, status: quest.status, currentStepIds: [], doneStepIds: [] }],
      }),
    )
  }

  const world = talkRecord(raw.world)
  const actors = (value: unknown) =>
    talkList(value).map((row) => {
      const actor = talkRecord(row)
      return { ...actor, id: talkDialogueNpcId(actor.id) }
    })
  const flags = readQuestFlags(raw)
  const snapshot: Record<string, unknown> = {
    ...raw,
    npcs: actors(raw.npcs),
    companions: actors(raw.companions),
    quests: [],
    questProgress: progress,
  }
  const dead = talkList(world.deadNpcIds).some(sameNpc)
  if (dead) return false

  const turn =
    Math.max(0, ...progress.map((row) => Math.max(row.updatedTurn, row.lastCompletedTurn ?? 0))) + 1
  const maintained = maintainQuestLibrary(snapshot, progress, pack, turn)
  const open = candidates.filter((def) => {
    const row = maintained.find((p) => p.questId === def.id)
    return !row || row.status === "available"
  })
  if (!open.length) return false

  const prereqs = buildPrerequisiteContext({ ...snapshot, questProgress: maintained })
  if (currentRegion) prereqs.regionIdsUnlocked.push(currentRegion)
  if (
    open.some(
      (def) =>
        maintained.some((p) => p.questId === def.id && p.status === "available") &&
        questStartEligible(def, prereqs, true),
    )
  )
    return true

  const items = (pack as Partial<QuestPack>).items
  const held = talkList(raw.heldItemIds)
    .filter((id): id is string => typeof id === "string")
    .map((id) => (items?.has(id) ? id : normalize(id)))
  const catalog: QuestCatalog = {
    defs: open,
    defById: (id) => open.find((def) => def.id === id),
  }
  // Keep unrelated saved quests available to prerequisite checks, but only simulate candidates.
  const openIds = new Set(open.map((def) => def.id))
  const result = evaluateQuestTurn({
    memory: {
      ...snapshot,
      questProgress: maintained.map((row) =>
        openIds.has(row.questId) || row.status !== "active" ? row : { ...row, currentStepIds: [] },
      ),
    },
    catalog,
    turn,
    locationId: here,
    regionId: currentRegion,
    timeOfDay: context.timeOfDay,
    presentNpcIds: [wanted],
    interactedNpcId: wanted,
    storyItemIds: held,
    flags,
    questTags: [],
    rumourTags: [],
    beatTags: [],
  })
  return open.some((def) =>
    result.memoryPatch.questProgress.some(
      (row) =>
        row.questId === def.id &&
        (row.status === "active" || row.status === "complete" || row.status === "failed"),
    ),
  )
}
