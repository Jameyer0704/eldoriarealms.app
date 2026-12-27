import type { QuestProgress, StepCondition } from "@/lib/game/quests/types"
import { locationIdsMatch } from "./location"
import {
  RIVERVALE_TUTORIAL_NPC_IDS,
  RIVERVALE_TUTORIAL_QUEST,
  RIVERVALE_TUTORIAL_QUEST_ID,
} from "./quest"
import type { LearnSignal, LearnWorldSnapshot } from "./types"

export function emptyTutorialSnapshot(locationId = "loc-lantern-bridge"): LearnWorldSnapshot {
  return {
    locationId,
    flags: [],
    itemIds: [],
    talkedNpcIds: [],
  }
}

export function startTutorialProgress(turn = 0): QuestProgress {
  return {
    questId: RIVERVALE_TUTORIAL_QUEST_ID,
    status: "active",
    currentStepIds: [RIVERVALE_TUTORIAL_QUEST.startStepId],
    doneStepIds: [],
    branchChoices: {},
    updatedTurn: turn,
  }
}

export function skipTutorialProgress(progress: QuestProgress, turn = 0): QuestProgress {
  return {
    ...progress,
    status: "failed",
    currentStepIds: [],
    updatedTurn: turn,
    failHint: "Welcome skipped. Open Help to replay it.",
  }
}

function npcIdFromHotspot(hotspotId: string | undefined): string | undefined {
  if (!hotspotId) return undefined
  if (hotspotId.startsWith("hs-npc-")) return hotspotId.slice("hs-npc-".length)
  if ((RIVERVALE_TUTORIAL_NPC_IDS as readonly string[]).includes(hotspotId)) return hotspotId
  return undefined
}

export function applyLearnSignal(
  snapshot: LearnWorldSnapshot,
  signal: LearnSignal,
): LearnWorldSnapshot {
  const next: LearnWorldSnapshot = {
    ...snapshot,
    flags: [...snapshot.flags],
    itemIds: [...snapshot.itemIds],
    talkedNpcIds: [...snapshot.talkedNpcIds],
  }
  const addFlag = (flag: string) => {
    if (!next.flags.includes(flag)) next.flags.push(flag)
  }

  switch (signal.type) {
    case "move":
      addFlag("learn_moved")
      break
    case "talk": {
      const npcId = signal.npcId ?? npcIdFromHotspot(signal.hotspotId)
      if (npcId && !next.talkedNpcIds.includes(npcId)) next.talkedNpcIds.push(npcId)
      addFlag("learn_talked")
      break
    }
    case "inspect":
      addFlag("learn_inspected")
      break
    case "pickup":
      addFlag("learn_picked_up")
      if (signal.itemId && !next.itemIds.includes(signal.itemId)) next.itemIds.push(signal.itemId)
      break
    case "journal":
      addFlag("learn_journal")
      break
    case "dice":
      next.lastDice = {
        skill: signal.skill ?? "Perception",
        dc: signal.dc ?? 10,
        success: signal.success ?? true,
      }
      addFlag("learn_dice_attempted")
      break
    case "fight":
      addFlag("learn_fight_hook")
      break
    case "next":
      addFlag("learn_ready_to_explore")
      break
    case "visit":
      next.locationId = signal.locationId
      break
    case "tooltip_seen":
      break
  }
  return next
}

export function tutorialConditionMet(
  condition: StepCondition,
  snapshot: LearnWorldSnapshot,
): boolean {
  switch (condition.type) {
    case "any":
      return condition.conditions.some((part) => tutorialConditionMet(part, snapshot))
    case "visit":
      return locationIdsMatch(snapshot.locationId, condition.locationId)
    case "talk":
      return snapshot.talkedNpcIds.includes(condition.npcId) || snapshot.flags.includes("learn_talked")
    case "have_item":
      return snapshot.itemIds.includes(condition.itemId)
    case "give_item":
      return snapshot.itemIds.includes(condition.itemId)
    case "bond":
      return false
    case "check": {
      if (snapshot.flags.includes("learn_dice_attempted")) return true
      if (!snapshot.lastDice) return false
      const skill = snapshot.lastDice.skill.trim().toLowerCase()
      return condition.skill
        .toLowerCase()
        .split("/")
        .some((part) => part.trim() === skill || part.trim() === "any")
    }
    case "flag":
      return snapshot.flags.includes(condition.flag)
    case "choice":
      return false
    default:
      return false
  }
}

export function currentTutorialStep(progress: QuestProgress) {
  const stepId = progress.currentStepIds[0]
  return RIVERVALE_TUTORIAL_QUEST.steps.find((step) => step.id === stepId) ?? null
}

export function advanceTutorialQuest(
  progress: QuestProgress,
  snapshot: LearnWorldSnapshot,
  turn = 0,
): QuestProgress {
  if (progress.status !== "active") return progress
  const step = currentTutorialStep(progress)
  if (!step) {
    return { ...progress, status: "complete", currentStepIds: [], updatedTurn: turn }
  }
  if (!tutorialConditionMet(step.completeWhen, snapshot)) return progress

  const doneStepIds = progress.doneStepIds.includes(step.id)
    ? progress.doneStepIds
    : [...progress.doneStepIds, step.id]
  const nextIds = Array.isArray(step.next) ? step.next : []
  if (nextIds.length === 0) {
    return {
      ...progress,
      status: "complete",
      currentStepIds: [],
      doneStepIds,
      updatedTurn: turn,
    }
  }
  return {
    ...progress,
    currentStepIds: nextIds,
    doneStepIds,
    updatedTurn: turn,
  }
}

export function walkTutorialGraph(
  signals: LearnSignal[],
  locationId = "loc-lantern-bridge",
): { progress: QuestProgress; snapshot: LearnWorldSnapshot } {
  let snapshot = emptyTutorialSnapshot(locationId)
  let progress = startTutorialProgress()
  signals.forEach((signal, index) => {
    snapshot = applyLearnSignal(snapshot, signal)
    progress = advanceTutorialQuest(progress, snapshot, index + 1)
  })
  return { progress, snapshot }
}

export function tutorialGraphIsLinear(): boolean {
  const steps = RIVERVALE_TUTORIAL_QUEST.steps
  if (steps[0]?.id !== RIVERVALE_TUTORIAL_QUEST.startStepId) return false
  for (let i = 0; i < steps.length; i += 1) {
    const step = steps[i]
    if (!step) return false
    const next = Array.isArray(step.next) ? step.next : []
    if (i === steps.length - 1) return next.length === 0
    if (next.length !== 1 || next[0] !== steps[i + 1]?.id) return false
  }
  return true
}
