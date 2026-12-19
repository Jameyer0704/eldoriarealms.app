import { ALL_QUEST_DEFS, questDefById, stepDef } from "@/lib/game/quests/authored"
import {
  buildPrerequisiteContext,
  questStartEligible,
} from "@/lib/game/quests/prerequisites"
import { maintainQuestLibrary } from "@/lib/game/quests/library-engine"
import { npcRomanceStage } from "@/lib/game/quests/bond-stage-stub"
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
  readTrackedQuestId,
  writeQuestFlags,
  writeQuestProgress,
  writeRumours,
  writeStoryBeats,
} from "@/lib/game/quests/progress"
import type {
  QuestDef,
  QuestProgress,
  QuestStep,
  StepCondition,
} from "@/lib/game/quests/types"
import { romanceStageAtLeast } from "@/lib/game/quests/types"
import {
  readQuestLocationId,
  readStarterScenarioId,
  resolvePlaceAlias,
} from "@/lib/game/quests/world-stub"
import { hearRumour } from "@/lib/game/rumours/hear"
import { recordStoryBeat } from "@/lib/game/story-beats/record"
import type { StoryMemoryQuest } from "@/lib/game/story-memory"
import { parseBeatTags, stripBeatTags } from "@/lib/game/story-beats/parse-beat-tags"
import { parseQuestTags, stripQuestTags } from "@/lib/game/quests/parse-quest-tags"
import { parseRumourTags, stripRumourTags } from "@/lib/game/rumours/parse-rumour-tags"

export type { QuestNotePayload }

export interface QuestTurnInput {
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
  return resolved === "loc_harbor_docks"
}

function startConditionMet(
  def: QuestDef,
  memory: unknown,
  ctx: Omit<QuestTurnInput, "questTags" | "rumourTags" | "beatTags" | "notes">,
): boolean {
  if (def.startWhen === "campaign_start") {
    return campaignStartEligible(memory, ctx.locationId)
  }
  return conditionMet(def.startWhen, def, null, memory, ctx, [], false)
}

function stepLocationOk(step: QuestStep, locationId: string): boolean {
  if (!step.locationId) return true
  return step.locationId === locationId
}

function conditionMet(
  cond: StepCondition,
  def: QuestDef,
  step: QuestStep | null,
  memory: unknown,
  ctx: Omit<QuestTurnInput, "questTags" | "rumourTags" | "beatTags">,
  questTags: { questId: string; stepId: string }[],
  tagRequired: boolean,
): boolean {
  switch (cond.type) {
    case "visit":
      return ctx.locationId === cond.locationId
    case "talk": {
      if (!ctx.presentNpcIds.includes(cond.npcId)) return false
      if (tagRequired && step) {
        return questTags.some(
          (t) => t.questId === def.id && t.stepId === step.id,
        )
      }
      return true
    }
    case "have_item":
      return (
        ctx.storyItemIds.includes(cond.itemId) &&
        (!step || stepLocationOk(step, ctx.locationId))
      )
    case "give_item":
      return (
        ctx.storyItemIds.includes(cond.itemId) &&
        ctx.presentNpcIds.includes(cond.npcId)
      )
    case "bond":
      return romanceStageAtLeast(npcRomanceStage(memory, cond.npcId), cond.stage)
    case "flag":
      return ctx.flags.includes(cond.flag)
    case "check": {
      if (!ctx.dice) return false
      const skill = ctx.dice.skill.toLowerCase()
      const needed = cond.skill.toLowerCase()
      if (!skill.includes(needed) && !needed.includes(skill)) return false
      return ctx.dice.dc === cond.dc
    }
    case "choice": {
      const choice = normalizeChoice(ctx.lastChoiceText)
      if (!choice) return false
      if (tagRequired && step) {
        return questTags.some(
          (t) => t.questId === def.id && t.stepId === step.id,
        )
      }
      return true
    }
    default:
      return false
  }
}

function normalizeChoice(text: string | undefined): string {
  if (!text) return ""
  return text.trim().toLowerCase()
}

function resolveBranch(
  step: QuestStep,
  choiceKey: string,
): string | undefined {
  if (!Array.isArray(step.next) && step.next.branch) {
    return step.next.options[choiceKey]
  }
  return undefined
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

function completeStep(
  def: QuestDef,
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
  let nextStepIds: string[] = []
  if (Array.isArray(step.next)) {
    nextStepIds = step.next
  } else if (choiceKey) {
    branchChoices[step.id] = choiceKey
    const target = step.next.options[choiceKey]
    if (target) nextStepIds = [target]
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

export function evaluateQuestTurn(input: QuestTurnInput): QuestTurnResult {
  let mem: Record<string, unknown> =
    input.memory && typeof input.memory === "object"
      ? { ...(input.memory as Record<string, unknown>) }
      : {}
  const notes: QuestNotePayload[] = []
  let flags = [...new Set([...readQuestFlags(mem), ...input.flags])]
  let progress = readQuestProgress(mem)
  const ctxBase = {
    memory: mem,
    turn: input.turn,
    locationId: input.locationId || readQuestLocationId(mem),
    presentNpcIds: input.presentNpcIds,
    storyItemIds: input.storyItemIds,
    flags,
    lastChoiceText: input.lastChoiceText,
    dice: input.dice,
  }

  for (const rumourId of input.rumourTags) {
    const heard = hearRumour(mem, rumourId, input.turn)
    mem = heard.memory
    flags = readQuestFlags(mem)
    ctxBase.flags = flags
  }

  for (const beatId of input.beatTags) {
    let textOverride: string | undefined
    if (beatId === "beat_court" && input.lastChoiceText) {
      const c = inferChoiceKey(
        { id: "court", title: "", journalText: "", completeWhen: { type: "choice", decisionId: "court_truth" }, next: [] },
        input.lastChoiceText,
      )
      if (c === "publish" || c === "trade") {
        textOverride = `You chose: ${c}`
      }
    }
    const recorded = recordStoryBeat(mem, beatId, input.turn, textOverride)
    mem = recorded.memory
  }

  const startedBefore = new Set(progress.map((p) => p.questId))
  const prereqCtx = buildPrerequisiteContext(mem)

  for (const def of ALL_QUEST_DEFS) {
      const existing = progress.find((p) => p.questId === def.id)
      if (existing && existing.status !== "available") continue
      const baseStart = startConditionMet(def, mem, ctxBase)
      if (!questStartEligible(def, prereqCtx, baseStart)) continue
      const row = progressFor(def)
      row.updatedTurn = input.turn
      if (existing) {
        progress = progress.map((p) => (p.questId === def.id ? row : p))
      } else {
        progress = [...progress, row]
      }
      if (!startedBefore.has(def.id)) {
        notes.push(noteStart(def))
        startedBefore.add(def.id)
      }
    }

  let updatedThisPass = true
  while (updatedThisPass) {
    updatedThisPass = false
    for (let i = 0; i < progress.length; i++) {
      const row = progress[i]
      if (row.status !== "active") continue
      const def = questDefById(row.questId)
      if (!def) continue
      for (const stepId of [...row.currentStepIds]) {
        const step = stepDef(def.id, stepId)
        if (!step) continue
        const needsTag =
          step.completeWhen.type === "talk" || step.completeWhen.type === "choice"
        const met = conditionMet(
          step.completeWhen,
          def,
          step,
          mem,
          ctxBase,
          input.questTags,
          needsTag,
        )
        if (!met) continue
        const failForwardHint =
          step.completeWhen.type === "check" && ctxBase.dice && !ctxBase.dice.success
            ? step.journalText
            : undefined
        if (failForwardHint && row.failHint !== failForwardHint) {
          notes.push(noteUpdate(def))
        }
        const choiceKey =
          step.completeWhen.type === "choice"
            ? inferChoiceKey(step, input.lastChoiceText)
            : undefined
        if (step.completeWhen.type === "choice" && !choiceKey) continue
        flags = applyOnComplete(flags, step)
        ctxBase.flags = flags
        const nextRow = completeStep(
          def,
          progress[i],
          step,
          choiceKey,
          input.turn,
          failForwardHint,
        )
        progress[i] = nextRow
        notes.push(noteUpdate(def))
        if (nextRow.status === "complete") {
          notes.push(noteComplete(def))
          notes.push(noteReward(def))
        }
        updatedThisPass = true
      }
    }
  }

  progress = maintainQuestLibrary(mem, progress, {
    defs: ALL_QUEST_DEFS,
    defById: questDefById,
  }, input.turn)

  mem = writeQuestFlags(mem, flags)
  mem = writeQuestProgress(mem, progress)
  const mirrored = mirrorQuestsToStoryMemory(progress)
  const existingQuests = Array.isArray(mem.quests)
    ? (mem.quests as StoryMemoryQuest[])
    : undefined
  const quests = mergeMirroredQuests(existingQuests, mirrored)
  mem = { ...mem, quests }

  const trackedQuestId = readTrackedQuestId(mem)

  return {
    memoryPatch: {
      questProgress: progress,
      questFlags: flags,
      rumours: readRumours(mem),
      storyBeats: readStoryBeats(mem),
      quests,
      ...(trackedQuestId ? { trackedQuestId } : {}),
    },
    notes,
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