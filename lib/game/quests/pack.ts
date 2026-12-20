import "server-only"
import { z } from "zod"
import {
  loadAuthoredItems,
  loadAuthoredQuests,
  loadAuthoredDialogue,
  type LoadAuthoredOptions,
  type QuestRecord,
} from "@/lib/content/authored"
import { indexAuthoredItems, type RewardItem } from "@/lib/game/items/authored"
import { HARBOR_CATALOG } from "@/lib/game/items/catalog-harbor"
import { REALM_CATALOG } from "@/lib/game/items/catalog-realm"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { createDialogueIndex } from "./dialogue"
import type { QuestCatalog } from "./library-engine"
import type { QuestDef, QuestStep, StepCondition } from "./types"

export interface QuestPack extends QuestCatalog, ReturnType<typeof createDialogueIndex> {
  items: ReadonlyMap<string, RewardItem>
}

export const engineId = (id: string) => id.replace(/-/g, "_")
const id = z.string().min(1)
const ids = z.array(id)
const bond = z.object({
  npc_id: id,
  kind: id,
  when_branch: z.object({ decision_id: id, branch: id }).optional(),
})
const faction = z.object({ faction_id: id, delta: z.number() })
const effects = z.object({
  bond: z.array(bond).default([]),
  faction_rep: z.array(faction).default([]),
  reputation: z.record(z.number()).default({}),
  sets_flags: ids.default([]),
})
const reward = effects.extend({
  xp: z.number().nonnegative().optional(),
  gold: z.number().nonnegative().optional(),
  text: z.string().default(""),
  item_ids: ids.default([]),
  items_by_branch: z.record(ids).default({}),
  branch_rewards: z.record(effects).default({}),
  unlocks: ids.optional(),
})
const extra = z.object({
  repo_id: id.optional(),
  start_step_id: id.optional(),
  romance_npc_id: id.optional(),
  faction_id: id.optional(),
  region_id: id.optional(),
  chapter_index: z.number().optional(),
  repeatable: z.object({ cadence: z.enum(["in_game_day", "daily_utc", "none"]) }).optional(),
})
const stage = z.enum(["stranger", "acquaintance", "friend", "spark", "confidant", "beloved"])
const check = z.object({ type: z.literal("check"), skill: id, dc: z.number() })
const itemEffect = z.object({ type: z.enum(["give_item", "grant_item"]), item_id: id })
const option = effects.extend({
  branch: id,
  text: id,
  requires: z.string().startsWith("a beloved partner").optional(),
  check: check.optional(),
  fail_forward_text: z.string().optional(),
  on_complete: z.array(itemEffect).default([]),
  unlocks: ids.optional(),
})
const metadata = z.object({
  room_id: id.optional(),
  milestone: z.object({ stage }).optional(),
  title: z.string().optional(),
  npc_ids: ids.optional(),
  requires_time: ids.optional(),
  fail_forward_text: z.string().optional(),
  complete_when_any: z.array(z.unknown()).min(1).optional(),
  next: z.union([ids, z.object({ branch: id, options: z.record(z.union([id, ids])) })]),
  choices: z.array(option).optional(),
  on_complete: z
    .array(
      z.discriminatedUnion("type", [
        z.object({ type: z.literal("set_flag"), flag: id }),
        z.object({ type: z.literal("give_item"), item_id: id }),
        z.object({ type: z.literal("grant_item"), item_id: id }),
      ]),
    )
    .default([]),
  on_complete_flags: ids.default([]),
  sets_flags: ids.default([]),
  sets_world_flag: id.optional(),
})
const rawCondition = z.discriminatedUnion("type", [
  z.object({ type: z.literal("visit"), location_id: id }),
  z.object({ type: z.literal("talk"), npc_id: id }),
  z.object({ type: z.literal("bond"), npc_id: id, stage }),
  z.object({ type: z.literal("have_item"), item_id: id }),
  z.object({ type: z.literal("give_item"), item_id: id, npc_id: id }),
  z.object({ type: z.literal("flag"), flag: id }),
  check,
  z.object({ type: z.literal("choice"), decision_id: id }),
  z.object({ type: z.literal("any"), conditions: z.array(z.unknown()).min(1) }),
])

const toBond = (b: z.infer<typeof bond>) => ({ npcId: authoredNpcId(b.npc_id), kind: b.kind })
const factions = (input: z.infer<typeof effects>) => [
  ...input.faction_rep.map((f) => ({ factionId: engineId(f.faction_id), delta: f.delta })),
  ...Object.entries(input.reputation).map(([key, delta]) => ({ factionId: engineId(key), delta })),
]

function projectQuest(
  row: QuestRecord,
  items: QuestPack["items"],
  questId: (raw: string) => string,
): QuestDef {
  const meta = extra.parse(row)
  const r = reward.parse(row.rewards ?? {})
  function itemId(raw: string) {
    const found = items.get(raw)
    if (!found) throw new Error("Missing item " + raw + " in " + row.id)
    return found.id
  }
  function condition(raw: unknown): StepCondition {
    const c = rawCondition.parse(raw)
    switch (c.type) {
      case "any":
        return { type: c.type, conditions: c.conditions.map(condition) }
      case "talk":
        return { type: c.type, npcId: authoredNpcId(c.npc_id) }
      case "bond":
        return { type: c.type, npcId: authoredNpcId(c.npc_id), stage: c.stage }
      case "visit":
        return { type: c.type, locationId: engineId(c.location_id) }
      case "have_item":
        return { type: c.type, itemId: itemId(c.item_id) }
      case "give_item":
        return { type: c.type, itemId: itemId(c.item_id), npcId: authoredNpcId(c.npc_id) }
      case "choice":
        return { type: c.type, decisionId: engineId(c.decision_id) }
      default:
        return c
    }
  }
  const stepIds = new Set(row.steps.map((s) => s.id))
  function stepId(raw: string) {
    if (!stepIds.has(raw)) throw new Error("Missing step " + raw + " in " + row.id)
    return engineId(raw)
  }
  const steps = row.steps.map((s): QuestStep => {
    const m = metadata.parse(s)
    const completeWhen = m.complete_when_any
      ? condition({ type: "any", conditions: m.complete_when_any })
      : condition(s.complete_when)
    const next = m.next
    const flags = [...m.on_complete_flags, ...m.sets_flags]
    if (m.sets_world_flag) flags.push(m.sets_world_flag)
    const grantItems: string[] = []
    for (const effect of m.on_complete) {
      if (effect.type === "set_flag") flags.push(effect.flag)
      else grantItems.push(itemId(effect.item_id))
    }
    if (!Array.isArray(next)) {
      const keys = new Set(m.choices?.map((c) => c.branch))
      if (
        completeWhen.type !== "choice" ||
        engineId(next.branch) !== completeWhen.decisionId ||
        keys.size !== m.choices?.length ||
        Object.keys(next.options).length !== keys.size ||
        !Object.keys(next.options).every((k) => keys.has(k))
      ) {
        throw new Error("Invalid branches in " + row.id + "/" + s.id)
      }
    }
    return {
      id: stepId(s.id),
      title: m.title ?? s.objective,
      journalText: s.journal_text,
      locationId: s.location_id && engineId(s.location_id),
      npcIds: m.npc_ids?.map(authoredNpcId),
      roomId: m.room_id && engineId(m.room_id),
      milestoneStage: m.milestone?.stage,
      completeWhen,
      requiresTime: m.requires_time,
      failForwardText: m.fail_forward_text,
      grantItems,
      onComplete: flags.map((flag) => ({ type: "set_flag", flag })),
      next: Array.isArray(next)
        ? next.map(stepId)
        : {
            branch: engineId(next.branch),
            options: Object.fromEntries(
              Object.entries(next.options).map(([key, target]) => [
                key,
                Array.isArray(target) ? target.map(stepId) : stepId(target),
              ]),
            ),
          },
      choices: m.choices?.map((choice) => {
        const key = choice.branch
        const branch = Object.hasOwn(r.branch_rewards, key) ? r.branch_rewards[key] : undefined
        const conditional = r.bond.filter(
          (b) =>
            b.when_branch?.branch === key &&
            completeWhen.type === "choice" &&
            engineId(b.when_branch.decision_id) === completeWhen.decisionId,
        )
        return {
          branch: key,
          text: choice.text,
          flags: choice.sets_flags,
          requiresBeloved: !!choice.requires,
          check: choice.check,
          failForwardText: choice.fail_forward_text,
          grantItems: choice.on_complete.map((e) => itemId(e.item_id)),
          reward: {
            items: Object.hasOwn(r.items_by_branch, key)
              ? r.items_by_branch[key].map(itemId)
              : undefined,
            bond: [...choice.bond, ...conditional, ...(branch?.bond ?? [])].map(toBond),
            flags: branch?.sets_flags,
            factionRep: [...factions(choice), ...(branch ? factions(branch) : [])],
            unlocks: choice.unlocks,
          },
        }
      }),
    }
  })
  const region = engineId(meta.region_id ?? row.region)
  // A side quest can carry the same explicit opt-out choices as a romance quest.
  // Only use its named giver for that shape, never the first person in the scene.
  const boundarySteps = steps.filter((s) => s.choices?.some((c) => c.branch === "friendship"))
  const actor =
    meta.romance_npc_id ??
    (row.kind === "romance" || boundarySteps.length ? row.giver_npc_id : undefined)
  const romanceNpcId = actor && authoredNpcId(actor)
  if (
    (row.kind === "romance" || boundarySteps.length) &&
    (!romanceNpcId ||
      boundarySteps.some((s) => s.npcIds?.length && !s.npcIds.includes(romanceNpcId)))
  ) {
    throw new Error("Missing or mismatched romance target in " + row.id)
  }
  return {
    id: questId(row.id),
    title: row.title,
    summary: row.summary,
    kind: row.kind === "side" ? "world" : row.kind === "daily" ? "repeatable" : row.kind,
    regionId: region === "ashbound" ? "ashbound_marches" : region,
    chapterMin: meta.chapter_index,
    romanceNpcId,
    factionId: meta.faction_id && engineId(meta.faction_id),
    startWhen: row.start_when === "campaign_start" ? "campaign_start" : condition(row.start_when),
    startStepId: stepId(meta.start_step_id ?? row.steps[0].id),
    steps,
    prerequisites: row.prereq_quest_ids?.map((key) => ({
      type: "quest_complete",
      questId: questId(key),
    })),
    repeatable: meta.repeatable,
    rewards: {
      xp: r.xp,
      gold: r.gold,
      text: r.text,
      items: r.item_ids.map(itemId),
      unlocks: r.unlocks,
      flags: r.sets_flags,
      bond: r.bond.filter((b) => !b.when_branch).map(toBond),
      factionRep: factions(r),
    },
  }
}

/** Server-only projection. Alternate roots are independent and never mutate the static registry. */
export function loadQuestPack(options?: Pick<LoadAuthoredOptions, "contentRoot">): QuestPack {
  const { byId: items } = indexAuthoredItems(loadAuthoredItems(options), [
    ...HARBOR_CATALOG,
    ...REALM_CATALOG,
  ])
  const quests = loadAuthoredQuests(options).filter((q) => q.rating === "pg13")
  const aliases = new Map(quests.map((q) => [q.id, extra.parse(q).repo_id ?? engineId(q.id)]))
  const questId = (raw: string) => aliases.get(raw) ?? engineId(raw)
  const defs = quests.map((q) => projectQuest(q, items, questId))
  const byId = new Map(defs.map((def) => [def.id, def]))
  if (byId.size !== defs.length) throw new Error("Duplicate repository quest ID")
  const defById = (raw: string) => byId.get(questId(raw))
  return { defs, items, defById, ...createDialogueIndex(loadAuthoredDialogue(options), defById) }
}
