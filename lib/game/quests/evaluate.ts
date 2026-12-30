import { ALL_QUEST_DEFS, questDefById } from "@/lib/game/quests/authored"
import { buildPrerequisiteContext, questLibraryPrerequisitesMet, questStartEligible } from "@/lib/game/quests/prerequisites"
import { sameQuestId } from "@/lib/game/quests/quest-ids"
import {
  finalizeQuestCompletion,
  maintainQuestLibrary,
  type QuestCatalog,
} from "@/lib/game/quests/library-engine"
import {
  isBelovedPartner,
  npcRomanceStage,
  romanceBlocked,
} from "@/lib/game/quests/bond-stage-stub"
import { readWorldFlags } from "./main-story"
import { mergeMirroredQuests, mirrorQuestsToStoryMemory } from "@/lib/game/quests/mirror"
import {
  noteComplete,
  noteReward,
  noteStart,
  noteUpdate,
  type QuestNotePayload,
} from "@/lib/game/quests/notes"
import {
  readQuestFlags,
  readQuestProgress,
  readRumours,
  readStoryBeats,
  writeQuestFlags,
  writeQuestProgress,
} from "@/lib/game/quests/progress"
import type {
  QuestDef,
  QuestRewards,
  QuestProgress,
  QuestStep,
  StepCondition,
} from "@/lib/game/quests/types"
import { QUEST_LOCATION_LABELS, romanceStageAtLeast } from "@/lib/game/quests/types"
import { exactLocation, GRAPH_LOCATIONS } from "@/lib/game/locations"
import { REALM_REGION_IDS } from "@/lib/world/regions/types"
import {
  canonicalQuestLocationId,
  readQuestLocationId,
  readStarterScenarioId,
  resolvePlaceAlias,
} from "@/lib/game/quests/world-stub"
import { pinQuest, readPinnedQuestId } from "@/lib/game/quests/journal-pin"
import { hearRumour } from "@/lib/game/rumours/hear"
import { recordStoryBeat } from "@/lib/game/story-beats/record"
import type { StoryMemoryQuest } from "@/lib/game/story-memory"
import { parseBeatTags, stripBeatTags } from "@/lib/game/story-beats/parse-beat-tags"
import { parseQuestTags, stripQuestTags } from "@/lib/game/quests/parse-quest-tags"
import { parseRumourTags, stripRumourTags } from "@/lib/game/rumours/parse-rumour-tags"

export type { QuestNotePayload }

export interface QuestSelection {
  questId: string
  stepId: string
  decisionId: string
  branch: string
  npcId?: string
}

export interface QuestTurnInput {
  /** Set when settle-turn substituted a location for an unresolved saved scene. */
  questLocationFallback?: boolean
  catalog?: QuestCatalog
  selection?: QuestSelection
  interactedNpcId?: string
  gift?: { itemId: string; npcId: string }
  regionId?: string
  roomId?: string
  timeOfDay?: string
  memory: unknown
  turn: number
  locationId: string
  presentNpcIds: string[]
  storyItemIds: string[]
  flags: string[]
  questTags: { questId: string; stepId: string }[]
  rumourTags: string[]
  beatTags: string[]
  lastChoiceText?: string
  dice?: { skill: string; dc: number; success: boolean }
  defeatedTargetIds?: string[]
}

export interface QuestTurnResult {
  memoryPatch: {
    questProgress: QuestProgress[]
    questFlags: string[]
    rumours: ReturnType<typeof readRumours>
    storyBeats: ReturnType<typeof readStoryBeats>
    quests: StoryMemoryQuest[]
    trackedQuestId?: string
  }
  notes: QuestNotePayload[]
  decisions: QuestSelection[]
  choices: (QuestSelection & { text: string })[]
  completions: {
    questId: string
    rewards: QuestRewards
    completionCount: number
    grantKey: string
  }[]
  itemAwards: { itemId: string; grantKey: string }[]
}

function campaignStartEligible(memory: unknown, locationId: string): boolean {
  const scenario = readStarterScenarioId(memory)
  if (scenario && scenario !== "sunken-court") return false
  const resolved =
    locationId ||
    readQuestLocationId(memory) ||
    resolvePlaceAlias(
      typeof (memory as { scene?: { where?: string } })?.scene?.where === "string"
        ? (memory as { scene: { where: string } }).scene.where
        : "",
    ) ||
    ""
  // PROVISIONAL (Wren, pending Jaden)
  // Turn-1 hook replaces the Docks-only start gate: the main quest may start from
  // any Harbor/Rivervale location once the hook's heart choice accepted it
  // (story memory provisionalTurn1Hook.answered === "heart"), or as before at the Docks.
  // The hook itself only marks the quest "available" (offered); see lib/game/hook/first-turn-hook.ts.
  if (resolved === "loc_harbor_docks") return true
  const hook = (memory as { provisionalTurn1Hook?: { answered?: unknown } } | null)?.provisionalTurn1Hook
  return hook?.answered === "heart"
}

/** Mirrors the scenario guard inside campaignStartEligible without changing that gate. */
function scenarioBlocksCampaignStart(memory: unknown): boolean {
  const scenario = readStarterScenarioId(memory)
  return !!scenario && scenario !== "sunken-court"
}

const OFFER_REGIONS = new Set<string>(["harbor_estuary", "harbor", ...REALM_REGION_IDS, "ashbound"])

/** Exact known location names/ids or regions only; narrator prose does not grant an offer. */
function knownOfferLocation(raw: string | undefined, defs: readonly QuestDef[], allowRegion = true): boolean {
  if (!raw || !raw.trim()) return false
  const key = canonicalQuestLocationId(raw)
  if (Object.hasOwn(QUEST_LOCATION_LABELS, key)) return true
  if (resolvePlaceAlias(raw)) return true
  const id = raw.trim().toLowerCase().replaceAll("-", "_")
  if (GRAPH_LOCATIONS.some((loc) => loc.id === id) || exactLocation(raw) || exactLocation(id)) return true
  if (Object.values(QUEST_LOCATION_LABELS).some((label) => label.toLowerCase() === raw.trim().toLowerCase())) return true
  if (key === "loc_harbor_docks" || /^(harbou?r( |_)?docks?|docks?|lantern( |_)quay)$/.test(raw.trim().toLowerCase())) return true
  if (allowRegion && OFFER_REGIONS.has(raw.trim().toLowerCase().replace(/[\s-]+/g, "_"))) return true
  return defs.some((def) => def.steps.some((step) => step.locationId && canonicalQuestLocationId(step.locationId) === key))
}

/** The settle-turn fallback maps an unresolved Rivervale scene onto Rivervale Quays. */
function offerLocationResolved(input: QuestTurnInput, memory: Record<string, unknown>, defs: readonly QuestDef[]): boolean {
  if (input.questLocationFallback) return false
  return knownOfferLocation(input.locationId || readQuestLocationId(memory), defs)
}

function startConditionMet(def: QuestDef, memory: unknown, ctx: QuestTurnInput): boolean {
  if (def.romanceNpcId) {
    if (romanceBlocked(memory, def.romanceNpcId) || !ctx.presentNpcIds.includes(def.romanceNpcId))
      return false
    if (ctx.interactedNpcId && ctx.interactedNpcId !== def.romanceNpcId) return false
    if (ctx.selection?.npcId && ctx.selection.npcId !== def.romanceNpcId) return false
  }
  if (def.startWhen === "campaign_start") {
    return campaignStartEligible(memory, ctx.locationId)
  }
  return conditionMet(def.startWhen, def, null, memory, ctx)
}

function stepLocationOk(step: QuestStep, locationId: string): boolean {
  if (!step.locationId) return true
  return canonicalQuestLocationId(step.locationId) === canonicalQuestLocationId(locationId)
}

function stepAvailable(
  def: QuestDef,
  step: QuestStep,
  ctx: QuestTurnInput,
  blocked: ReadonlySet<string>,
) {
  if (!stepLocationOk(step, ctx.locationId)) return false
  if (step.roomId && step.roomId !== ctx.roomId) return false
  if (step.requiresTime?.length && !step.requiresTime.includes(ctx.timeOfDay ?? "")) return false
  const npc = def.romanceNpcId
  if (!npc) return true
  if (blocked.has(npc) || romanceBlocked(ctx.memory, npc)) return false
  if (step.npcIds?.includes(npc) && !ctx.presentNpcIds.includes(npc)) return false
  if (
    def.startWhen !== "campaign_start" &&
    def.startWhen.type === "bond" &&
    !conditionMet(def.startWhen, def, null, ctx.memory, ctx)
  )
    return false
  return (
    !step.milestoneStage ||
    romanceStageAtLeast(npcRomanceStage(ctx.memory, npc), step.milestoneStage)
  )
}

function conditionMet(
  cond: StepCondition,
  def: QuestDef,
  step: QuestStep | null,
  memory: unknown,
  ctx: QuestTurnInput,
): boolean {
  const tagged = ctx.questTags.some(
    (t) => t.questId === def.id && t.stepId === (step?.id ?? def.startStepId),
  )
  switch (cond.type) {
    case "any":
      return cond.conditions.some((part) => conditionMet(part, def, step, memory, ctx))
    case "visit":
      return canonicalQuestLocationId(ctx.locationId) === canonicalQuestLocationId(cond.locationId)
    case "talk":
      if (!ctx.presentNpcIds.includes(cond.npcId)) return false
      if (ctx.interactedNpcId && ctx.interactedNpcId !== cond.npcId) return false
      if (tagged) return true
      if (!step) return ctx.interactedNpcId === cond.npcId
      // Deterministic talk: the player addressed this NPC by a structured interaction,
      // or the player's own action text names them while they are present here.
      if (ctx.interactedNpcId === cond.npcId) return true
      if (ctx.selection?.npcId) return ctx.selection.npcId === cond.npcId
      return talkActionNamesNpc(ctx.lastChoiceText, cond.npcId)
    case "have_item":
      return (
        ctx.storyItemIds.includes(cond.itemId) && (!step || stepLocationOk(step, ctx.locationId))
      )
    case "give_item":
      return (
        ctx.gift?.npcId === cond.npcId &&
        ctx.gift.itemId === cond.itemId &&
        (!ctx.interactedNpcId || ctx.interactedNpcId === cond.npcId) &&
        ctx.storyItemIds.includes(cond.itemId) &&
        ctx.presentNpcIds.includes(cond.npcId)
      )
    case "bond":
      return romanceStageAtLeast(npcRomanceStage(memory, cond.npcId), cond.stage)
    case "flag":
      return ctx.flags.includes(cond.flag)
    case "check": {
      if (!ctx.dice || ctx.dice.dc !== cond.dc) return false
      const skill = ctx.dice.skill.trim().toLowerCase()
      return (
        !!skill &&
        cond.skill
          .toLowerCase()
          .split("/")
          .some((s) => s.trim() === skill || s === "any")
      )
    }
    case "defeat": {
      const defeated = new Set([
        ...(ctx.defeatedTargetIds ?? []),
        ...ctx.flags
          .filter((flag) => flag.startsWith("defeated_"))
          .map((flag) => flag.slice("defeated_".length)),
      ])
      if (memory && typeof memory === "object") {
        const raw = (memory as { defeatedTargetIds?: unknown }).defeatedTargetIds
        if (Array.isArray(raw)) {
          for (const id of raw) if (typeof id === "string") defeated.add(id)
        }
      }
      return defeated.has(cond.targetId) || tagged
    }
    case "choice": {
      const pick = ctx.selection
      if (def.romanceNpcId) {
        if (!ctx.presentNpcIds.includes(def.romanceNpcId)) return false
        if (!romanceStageAtLeast(npcRomanceStage(memory, def.romanceNpcId), "friend")) return false
        if (pick && pick.npcId !== def.romanceNpcId) return false
        if (!pick && ctx.interactedNpcId !== def.romanceNpcId) return false
        if (ctx.interactedNpcId && ctx.interactedNpcId !== def.romanceNpcId) return false
      } else if (step?.npcIds?.length) {
        const target = pick?.npcId ?? ctx.interactedNpcId
        if (
          target &&
          ((!step.npcIds.includes(target) && !step.npcIds.includes("companion")) ||
            !ctx.presentNpcIds.includes(target))
        )
          return false
      }
      if (pick)
        return (
          pick.questId === def.id && pick.stepId === step?.id && pick.decisionId === cond.decisionId
        )
      return tagged && ctx.questTags.length === 1 && !!normalizeChoice(ctx.lastChoiceText)
    }
    default:
      return false
  }
}

/** True when the player's action text names the NPC (id words, full name, or a name part of 4+ letters). */
function talkActionNamesNpc(text: string | undefined, npcId: string): boolean {
  if (!text) return false
  const hay = " " + text.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim() + " "
  const parts = npcId.toLowerCase().split(/[_-]+/).filter(Boolean)
  if (!parts.length) return false
  if (hay.includes(" " + parts.join(" ") + " ")) return true
  return parts.some((part) => part.length >= 4 && hay.includes(" " + part + " "))
}

function normalizeChoice(text: string | undefined): string {
  if (!text) return ""
  return text.trim().toLowerCase()
}

/** A choice is a public caption plus the identifiers required to submit it, without its effects. */
function offeredChoices(
  progress: QuestProgress[],
  catalog: QuestCatalog,
  ctx: QuestTurnInput,
  blocked: ReadonlySet<string>,
) {
  const out: QuestTurnResult["choices"] = []
  for (const row of progress) {
    if (row.status !== "active") continue
    const def = catalog.defById(row.questId)
    if (!def) continue
    for (const step of def.steps) {
      if (
        !row.currentStepIds.includes(step.id) ||
        step.completeWhen.type !== "choice" ||
        !step.choices
      )
        continue
      if (!stepAvailable(def, step, ctx, blocked)) continue
      const npcId =
        def.romanceNpcId ??
        ctx.interactedNpcId ??
        (step.npcIds?.length === 1 ? step.npcIds[0] : undefined)
      for (const choice of step.choices) {
        const selection = {
          questId: def.id,
          stepId: step.id,
          decisionId: step.completeWhen.decisionId,
          npcId,
          branch: choice.branch,
        }
        if (!conditionMet(step.completeWhen, def, step, ctx.memory, { ...ctx, selection })) continue
        if (choice.requiresBeloved && (!npcId || !isBelovedPartner(ctx.memory, npcId))) continue
        out.push({ ...selection, text: choice.text })
      }
    }
  }
  return out
}

function branchKey(step: QuestStep, input: QuestTurnInput): string | undefined {
  const choice = normalizeChoice(input.lastChoiceText)
  // A branch ID from a structured action takes precedence over any display text.
  let key = input.selection?.branch
  if (!input.selection && step.choices) {
    const matches = step.choices.filter(
      (c) => c.branch === choice || normalizeChoice(c.text) === choice,
    )
    if (matches.length !== 1) return
    key = matches[0].branch
  }
  if (!key && !input.selection && !step.choices) key = inferChoiceKey(step, choice)
  if (!key || (step.choices && !step.choices.some((c) => c.branch === key))) return
  if (!Array.isArray(step.next) && !Object.hasOwn(step.next.options, key)) return
  return key
}

function applyOnComplete(flags: string[], step: QuestStep): string[] {
  let next = flags
  for (const effect of step.onComplete ?? []) {
    if (effect.type === "set_flag" && !next.includes(effect.flag)) {
      next = [...next, effect.flag]
    }
  }
  return next
}

function stepGrants(step: QuestStep, key?: string) {
  return [
    ...(step.grantItems ?? []),
    ...(step.choices?.find((c) => c.branch === key)?.grantItems ?? []),
  ]
}

function completeStep(
  progress: QuestProgress,
  step: QuestStep,
  choiceKey: string | undefined,
  turn: number,
  failHint?: string,
): QuestProgress {
  const doneStepIds = progress.doneStepIds.includes(step.id)
    ? progress.doneStepIds
    : [...progress.doneStepIds, step.id]
  const branchChoices = { ...progress.branchChoices }
  if (choiceKey) branchChoices[step.id] = choiceKey
  let nextStepIds: string[] = []
  if (Array.isArray(step.next)) {
    nextStepIds = step.next
  } else if (choiceKey) {
    const target = step.next.options[choiceKey]
    nextStepIds = Array.isArray(target) ? target : [target]
  }
  return {
    ...progress,
    status: nextStepIds.length ? "active" : "complete",
    currentStepIds: nextStepIds,
    doneStepIds,
    branchChoices,
    updatedTurn: turn,
    ...(failHint ? { failHint } : { failHint: undefined }),
  }
}

function progressFor(def: QuestDef): QuestProgress {
  return {
    questId: def.id,
    status: "active",
    currentStepIds: [def.startStepId],
    doneStepIds: [],
    branchChoices: {},
    updatedTurn: 0,
  }
}

function inferChoiceKey(step: QuestStep, lastChoiceText: string | undefined): string {
  const choice = normalizeChoice(lastChoiceText)
  if (!choice) return ""
  if (!Array.isArray(step.next) && step.next.options) {
    for (const key of Object.keys(step.next.options)) {
      if (choice.includes(key)) return key
    }
    if (choice.includes("ysra")) return "ysra"
    if (choice.includes("orren")) return "orren"
    if (choice.includes("publish")) return "publish"
    if (choice.includes("trade")) return "trade"
    if (choice.includes("lean")) return "lean_in"
    if (choice.includes("not yet")) return "not_yet"
    if (choice.includes("friend")) return "friendship"
    if (choice.includes("save") || choice.includes("inn")) return "save_inn"
    if (choice.includes("hijack") || choice.includes("veiled")) return "hijack"
  }
  return choice
}

export function isKnownOfferLocation(raw: string | undefined, allowRegion = true): boolean {
  return knownOfferLocation(raw, [], allowRegion)
}

export function evaluateQuestTurn(input: QuestTurnInput): QuestTurnResult {
  let mem: Record<string, unknown> =
    input.memory && typeof input.memory === "object"
      ? { ...(input.memory as Record<string, unknown>) }
      : {}
  const notes: QuestNotePayload[] = []
  const decisions: QuestSelection[] = []
  const blocked = new Set<string>()
  const completions: QuestTurnResult["completions"] = []
  const itemAwards: QuestTurnResult["itemAwards"] = []
  const catalog = input.catalog ?? { defs: ALL_QUEST_DEFS, defById: questDefById }
  let flags = [...new Set([...readQuestFlags(mem), ...input.flags])]
  let progress = readQuestProgress(mem)
  const worldFlags = readWorldFlags(mem)
  const ctxBase = {
    ...input,
    locationId: canonicalQuestLocationId(input.locationId || readQuestLocationId(mem)),
    flags: [...flags, ...worldFlags],
    defeatedTargetIds: input.defeatedTargetIds,
  }

  for (const rumourId of input.rumourTags) {
    const heard = hearRumour(mem, rumourId, input.turn)
    mem = heard.memory
    flags = [...new Set([...flags, ...readQuestFlags(mem)])]
    ctxBase.flags = [...flags, ...worldFlags]
  }

  for (const beatId of input.beatTags) {
    let textOverride: string | undefined
    if (beatId === "beat_court" && input.lastChoiceText) {
      const c = inferChoiceKey(
        {
          id: "court",
          title: "",
          journalText: "",
          completeWhen: { type: "choice", decisionId: "court_truth" },
          next: [],
        },
        input.lastChoiceText,
      )
      if (c === "publish" || c === "trade") {
        textOverride = `You chose: ${c}`
      }
    }
    const recorded = recordStoryBeat(mem, beatId, input.turn, textOverride)
    mem = recorded.memory
  }

  const flagged = writeQuestFlags(mem, ctxBase.flags)
  progress = maintainQuestLibrary(flagged, progress, catalog, input.turn)
  const prereqCtx = buildPrerequisiteContext(writeQuestProgress(flagged, progress))
  if (input.regionId) prereqCtx.regionIdsUnlocked.push(input.regionId)

  for (const def of catalog.defs) {
    const existing = progress.find((p) => sameQuestId(p.questId, def.id))
    if (existing && existing.status !== "available") continue
    const baseStart = startConditionMet(def, mem, ctxBase)
    if (!questStartEligible(def, prereqCtx, baseStart)) {
      // Offered state: a campaign-start main quest that is not accepted yet (for example a
      // start away from the Docks, before the hook's heart choice) is recorded as
      // "available" so quest state and the journal show the offer. It becomes active
      // below once startConditionMet holds (Docks arrival or acceptance).
      if (
        !existing &&
        def.startWhen === "campaign_start" &&
        offerLocationResolved(input, mem, catalog.defs) &&
        !scenarioBlocksCampaignStart(mem) &&
        questLibraryPrerequisitesMet(def, prereqCtx)
      ) {
        progress = [
          ...progress,
          {
            questId: def.id,
            status: "available",
            currentStepIds: [def.startStepId],
            doneStepIds: [],
            branchChoices: {},
            updatedTurn: input.turn,
          },
        ]
      }
      continue
    }
    const row = progressFor(def)
    row.updatedTurn = input.turn
    if (existing?.completionCount) row.completionCount = existing.completionCount
    if (existing) {
      progress = progress.map((p) => (sameQuestId(p.questId, def.id) ? row : p))
    } else {
      progress = [...progress, row]
    }
    notes.push(noteStart(def))
  }

  let updatedThisPass = true
  while (updatedThisPass) {
    updatedThisPass = false
    for (let i = 0; i < progress.length; i++) {
      const row = progress[i]
      if (row.status !== "active") continue
      const def = catalog.defById(row.questId)
      if (!def) continue
      for (const stepId of row.currentStepIds) {
        const step = def.steps.find((s) => s.id === stepId)
        if (!step || row.doneStepIds.includes(stepId)) continue
        if (!stepAvailable(def, step, ctxBase, blocked)) continue
        if (step.failWhen && conditionMet(step.failWhen, def, step, mem, ctxBase)) {
          progress[i] = {
            ...row,
            status: "failed",
            failHint: step.failHint ?? step.journalText,
            updatedTurn: input.turn,
          }
          updatedThisPass = true
          break
        }
        if (!conditionMet(step.completeWhen, def, step, mem, ctxBase)) continue
        let choiceKey: string | undefined
        let failForwardHint =
          step.completeWhen.type === "check" && input.dice && !input.dice.success
            ? (step.failForwardText ?? step.journalText)
            : undefined
        if (step.completeWhen.type === "choice") {
          choiceKey = branchKey(step, input)
          if (!choiceKey) continue
          const selected = step.choices?.find((c) => c.branch === choiceKey)
          const target = input.selection?.npcId ?? input.interactedNpcId
          if (
            selected?.requiresBeloved &&
            (!target || !input.presentNpcIds.includes(target) || !isBelovedPartner(mem, target))
          )
            continue
          if (selected?.check) {
            if (!conditionMet(selected.check, def, step, mem, ctxBase)) continue
            if (!input.dice?.success) {
              if (!selected.failForwardText) continue
              failForwardHint = selected.failForwardText
            }
          }
          flags = [...new Set([...flags, ...(selected?.flags ?? [])])]
          if (def.romanceNpcId && (choiceKey === "friendship" || choiceKey === "not_yet"))
            blocked.add(def.romanceNpcId)
          decisions.push({
            questId: def.id,
            stepId,
            decisionId: step.completeWhen.decisionId,
            branch: choiceKey,
            npcId: def.romanceNpcId,
          })
        }
        flags = applyOnComplete(flags, step)
        ctxBase.flags = [...flags, ...worldFlags]
        const runKey = def.id + ":" + ((row.completionCount ?? 0) + 1)
        // Some packs list a step grant again in the final rewards. Credit it only once per run.
        const granted = new Set(
          def.steps.flatMap((s) =>
            row.doneStepIds.includes(s.id) ? stepGrants(s, row.branchChoices[s.id]) : [],
          ),
        )
        const award = (itemId: string) => {
          if (granted.has(itemId)) return
          granted.add(itemId)
          itemAwards.push({ itemId, grantKey: runKey + ":" + itemId })
        }
        stepGrants(step, choiceKey).forEach(award)
        const nextRow = completeStep(row, step, choiceKey, input.turn, failForwardHint)
        progress[i] = nextRow
        notes.push(noteUpdate(def))
        if (nextRow.status === "complete") {
          const completed = finalizeQuestCompletion(def, nextRow, input.turn, mem)
          progress[i] = completed.progress
          if (completed.rewards) {
            completed.rewards.items?.forEach(award)
            flags = [...new Set([...flags, ...(completed.rewards.flags ?? [])])]
            ctxBase.flags = [...flags, ...worldFlags]
            completions.push({
              questId: def.id,
              rewards: completed.rewards,
              completionCount: completed.progress.completionCount!,
              grantKey: runKey,
            })
            notes.push(noteComplete(def), noteReward(def))
          }
        }
        updatedThisPass = true
        break
      }
    }
  }

  mem = writeQuestFlags(mem, flags)
  mem = writeQuestProgress(mem, progress)
  const mirrored = mirrorQuestsToStoryMemory(progress, catalog.defById)
  const existingQuests = Array.isArray(mem.quests) ? (mem.quests as StoryMemoryQuest[]) : undefined
  const quests = mergeMirroredQuests(existingQuests, mirrored)
  mem = { ...mem, quests }

  if (!readPinnedQuestId(mem)) {
    const startedMain = progress.find((row) => {
      if (row.status !== "active") return false
      return catalog.defById(row.questId)?.kind === "main"
    })
    if (startedMain) mem = pinQuest(mem, startedMain.questId)
  }

  const trackedQuestId = readPinnedQuestId(mem)

  return {
    memoryPatch: {
      questProgress: progress,
      questFlags: flags,
      rumours: readRumours(mem),
      storyBeats: readStoryBeats(mem),
      quests,
      ...(trackedQuestId ? { trackedQuestId, activeQuestId: trackedQuestId } : {}),
    },
    notes,
    decisions,
    completions,
    itemAwards,
    choices: offeredChoices(progress, catalog, ctxBase, blocked),
  }
}

export {
  parseQuestTags,
  stripQuestTags,
  parseRumourTags,
  stripRumourTags,
  parseBeatTags,
  stripBeatTags,
}
export { questPromptContext } from "@/lib/game/quests/prompt-context"
export { readQuestProgress } from "@/lib/game/quests/progress"
