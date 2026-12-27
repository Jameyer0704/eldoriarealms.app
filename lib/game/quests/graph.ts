import type { QuestRegistryStubs } from "@/lib/game/content/quests/registries"
import type { QuestDef, QuestStep, StepCondition } from "@/lib/game/quests/types"

export type QuestGraphIssueCode =
  | "missing_start"
  | "unknown_next"
  | "unreachable_stage"
  | "missing_region"
  | "missing_location"
  | "location_region_mismatch"
  | "missing_npc"
  | "missing_item"
  | "missing_defeat_target"
  | "choice_without_branches"
  | "empty_steps"

export interface QuestGraphIssue {
  questId: string
  stepId?: string
  code: QuestGraphIssueCode
  detail: string
}

export interface QuestGraphValidation {
  ok: boolean
  issues: QuestGraphIssue[]
}

function nextIds(step: QuestStep): string[] {
  if (Array.isArray(step.next)) return step.next
  return Object.values(step.next.options).flatMap((target) =>
    Array.isArray(target) ? target : [target],
  )
}

function walkCondition(
  cond: StepCondition,
  quest: QuestDef,
  step: QuestStep | undefined,
  registries: QuestRegistryStubs,
  issues: QuestGraphIssue[],
) {
  switch (cond.type) {
    case "any":
      for (const part of cond.conditions) walkCondition(part, quest, step, registries, issues)
      return
    case "visit":
      checkLocation(cond.locationId, quest, step, registries, issues)
      return
    case "talk":
    case "bond":
      if (!registries.npcIds.has(cond.npcId)) {
        issues.push({
          questId: quest.id,
          stepId: step?.id,
          code: "missing_npc",
          detail: cond.npcId,
        })
      }
      return
    case "have_item":
      if (!registries.itemIds.has(cond.itemId)) {
        issues.push({
          questId: quest.id,
          stepId: step?.id,
          code: "missing_item",
          detail: cond.itemId,
        })
      }
      return
    case "give_item":
      if (!registries.itemIds.has(cond.itemId)) {
        issues.push({
          questId: quest.id,
          stepId: step?.id,
          code: "missing_item",
          detail: cond.itemId,
        })
      }
      if (!registries.npcIds.has(cond.npcId)) {
        issues.push({
          questId: quest.id,
          stepId: step?.id,
          code: "missing_npc",
          detail: cond.npcId,
        })
      }
      return
    case "defeat":
      if (!registries.defeatTargetIds.has(cond.targetId)) {
        issues.push({
          questId: quest.id,
          stepId: step?.id,
          code: "missing_defeat_target",
          detail: cond.targetId,
        })
      }
      return
    default:
      return
  }
}

function checkLocation(
  locationId: string,
  quest: QuestDef,
  step: QuestStep | undefined,
  registries: QuestRegistryStubs,
  issues: QuestGraphIssue[],
) {
  if (!registries.locationIds.has(locationId)) {
    issues.push({
      questId: quest.id,
      stepId: step?.id,
      code: "missing_location",
      detail: locationId,
    })
    return
  }
  const region = registries.locationRegion.get(locationId)
  if (quest.regionId && region && region !== quest.regionId) {
    issues.push({
      questId: quest.id,
      stepId: step?.id,
      code: "location_region_mismatch",
      detail: `${locationId} is in ${region}, quest is ${quest.regionId}`,
    })
  }
}

export function validateQuestGraph(
  quests: QuestDef[],
  registries: QuestRegistryStubs,
): QuestGraphValidation {
  const issues: QuestGraphIssue[] = []
  for (const quest of quests) {
    if (!quest.steps.length) {
      issues.push({ questId: quest.id, code: "empty_steps", detail: "Quest has no stages" })
      continue
    }
    if (quest.regionId && !registries.regionIds.has(quest.regionId)) {
      issues.push({ questId: quest.id, code: "missing_region", detail: quest.regionId })
    }
    if (quest.romanceNpcId && !registries.npcIds.has(quest.romanceNpcId)) {
      issues.push({
        questId: quest.id,
        code: "missing_npc",
        detail: quest.romanceNpcId,
      })
    }
    const byId = new Map(quest.steps.map((step) => [step.id, step]))
    if (!byId.has(quest.startStepId)) {
      issues.push({
        questId: quest.id,
        code: "missing_start",
        detail: quest.startStepId,
      })
    }
    if (quest.startWhen !== "campaign_start") {
      walkCondition(quest.startWhen, quest, undefined, registries, issues)
    }
    for (const itemId of quest.rewards.items ?? []) {
      if (!registries.itemIds.has(itemId)) {
        issues.push({ questId: quest.id, code: "missing_item", detail: itemId })
      }
    }
    for (const bond of quest.rewards.bond ?? []) {
      if (!registries.npcIds.has(bond.npcId)) {
        issues.push({ questId: quest.id, code: "missing_npc", detail: bond.npcId })
      }
    }
    for (const step of quest.steps) {
      if (step.locationId) checkLocation(step.locationId, quest, step, registries, issues)
      for (const npcId of step.npcIds ?? []) {
        if (!registries.npcIds.has(npcId)) {
          issues.push({
            questId: quest.id,
            stepId: step.id,
            code: "missing_npc",
            detail: npcId,
          })
        }
      }
      walkCondition(step.completeWhen, quest, step, registries, issues)
      if (step.failWhen) walkCondition(step.failWhen, quest, step, registries, issues)
      if (step.completeWhen.type === "choice") {
        if (Array.isArray(step.next) || !step.choices?.length) {
          issues.push({
            questId: quest.id,
            stepId: step.id,
            code: "choice_without_branches",
            detail: step.completeWhen.decisionId,
          })
        }
      }
      for (const target of nextIds(step)) {
        if (!byId.has(target)) {
          issues.push({
            questId: quest.id,
            stepId: step.id,
            code: "unknown_next",
            detail: target,
          })
        }
      }
      for (const itemId of step.grantItems ?? []) {
        if (!registries.itemIds.has(itemId)) {
          issues.push({
            questId: quest.id,
            stepId: step.id,
            code: "missing_item",
            detail: itemId,
          })
        }
      }
    }
    const reachable = new Set<string>()
    const pending = [quest.startStepId]
    while (pending.length) {
      const id = pending.pop()!
      if (reachable.has(id)) continue
      reachable.add(id)
      const step = byId.get(id)
      if (!step) continue
      pending.push(...nextIds(step))
    }
    for (const step of quest.steps) {
      if (!reachable.has(step.id)) {
        issues.push({
          questId: quest.id,
          stepId: step.id,
          code: "unreachable_stage",
          detail: step.id,
        })
      }
    }
  }
  return { ok: issues.length === 0, issues }
}
