import { readWorldClock, type WorldClock } from "@/lib/game/world-clock"
import { authoredNpcId } from "@/lib/world/cast/authored-id"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { resolveNpcContentId } from "@/lib/world2d/npc/context"

export type TalkRecord = Record<string, unknown>

export function talkRecord(value: unknown): TalkRecord {
  return value !== null && typeof value === "object" && !Array.isArray(value)
    ? (value as TalkRecord)
    : {}
}

export function talkList(value: unknown): unknown[] {
  return Array.isArray(value) ? value : []
}

export function talkDialogueNpcId(value: unknown): string {
  if (typeof value !== "string" || !value.trim()) return ""
  return authoredNpcId(resolveNpcContentId(canonicalNpcId(value)))
}

/** Only the state needed to select dialogue; personal save data stays in the browser. */
export interface NpcDialogueRequest {
  npcId: string
  mapId: string
  locationId: string
  timeOfDay: string
  memory: TalkRecord
}

export interface NpcAuthoredDialogue {
  id: string
  context: string
  text: string
}

export interface NpcQuestNarration {
  text: ""
  narrator: "quest"
}

/** Show this PG-13 greeting, then send one narrator turn for the active or starting quest. */
export interface NpcQuestStartDialogue extends NpcAuthoredDialogue {
  narrator: "quest-start" | "quest-active"
}

export type NpcDialogueResponse =
  | NpcAuthoredDialogue
  | NpcQuestNarration
  | NpcQuestStartDialogue
  | null

export function isQuestStartGreeting(
  value: NpcDialogueResponse | null | undefined,
): value is NpcQuestStartDialogue {
  return Boolean(
    value &&
    "narrator" in value &&
    (value.narrator === "quest-start" || value.narrator === "quest-active"),
  )
}

export function isQuestNarration(value: NpcDialogueResponse | null | undefined): boolean {
  return Boolean(value && "narrator" in value && value.narrator === "quest")
}

export function buildNpcDialogueRequest(input: {
  npcId: string
  mapId: string
  locationId: string
  memory?: unknown
  clock?: WorldClock
}): NpcDialogueRequest {
  const memory = talkRecord(input.memory)
  const world = talkRecord(memory.world)
  const npcId = talkDialogueNpcId(input.npcId)
  const actors = (value: unknown) =>
    talkList(value)
      .map(talkRecord)
      .filter((row) => talkDialogueNpcId(row.id) === npcId)
      .map((row) => ({
        id: npcId,
        affection: typeof row.affection === "number" ? row.affection : 0,
        stage: typeof row.stage === "string" ? row.stage : undefined,
        romanceable: typeof row.romanceable === "boolean" ? row.romanceable : undefined,
        romanceDeclined: row.romanceDeclined === true,
        romancePaused: row.romancePaused === true,
      }))
  const progress = talkList(memory.questProgress).map((value) => {
    const row = talkRecord(value)
    return {
      questId: row.questId,
      status: row.status,
      currentStepIds: talkList(row.currentStepIds),
      doneStepIds: talkList(row.doneStepIds),
      ...(typeof row.updatedTurn === "number" ? { updatedTurn: row.updatedTurn } : {}),
      ...(typeof row.completionCount === "number" ? { completionCount: row.completionCount } : {}),
      ...(typeof row.lastCompletedTurn === "number"
        ? { lastCompletedTurn: row.lastCompletedTurn }
        : {}),
      ...(typeof row.lastCompletedUtcDay === "string"
        ? { lastCompletedUtcDay: row.lastCompletedUtcDay }
        : {}),
      ...(typeof row.lastCompletedGameDay === "number"
        ? { lastCompletedGameDay: row.lastCompletedGameDay }
        : {}),
    }
  })
  const flags = Array.isArray(memory.questFlags)
    ? memory.questFlags.filter((f) => typeof f === "string")
    : Object.fromEntries(Object.entries(talkRecord(memory.questFlags)).filter(([, v]) => v === true))
  const clock = input.clock ?? readWorldClock(input.memory ? memory : null)
  const snapshot = {
    npcs: actors(memory.npcs),
    companions: actors(memory.companions),
    questProgress: progress,
    quests: talkList(memory.quests).map((value) => {
      const row = talkRecord(value)
      return {
        id: row.id,
        status: row.status,
        objectives: talkList(row.objectives).map((value) => {
          const objective = talkRecord(value)
          return { id: objective.id, done: objective.done === true }
        }),
      }
    }),
    questFlags: flags,
    world: {
      deadNpcIds: talkList(world.deadNpcIds)
        .filter((id): id is string => typeof id === "string")
        .map(talkDialogueNpcId),
      unlockedRegionIds: talkList(world.unlockedRegionIds).filter(
        (id): id is string => typeof id === "string",
      ),
      worldFlags: Object.fromEntries(
        Object.entries(talkRecord(world.worldFlags)).filter(([, v]) => v === true),
      ),
    },
    heldItemIds: talkList(memory.heldItemIds).filter((id): id is string => typeof id === "string"),
    clock: { day: clock.day },
    rollingSummary: { chapterIndex: talkRecord(memory.rollingSummary).chapterIndex },
    rumours: talkList(memory.rumours)
      .map(talkRecord)
      .filter((row) => typeof row.id === "string")
      .slice(0, 12)
      .map((row) => ({
        id: row.id,
        heardTurn: typeof row.heardTurn === "number" ? row.heardTurn : 0,
        source: typeof row.source === "string" ? row.source : "",
      })),
    ...(typeof memory.starterScenarioId === "string"
      ? { starterScenarioId: memory.starterScenarioId }
      : {}),
    ...(talkRecord(memory.provisionalTurn1Hook).answered === "heart"
      ? { provisionalTurn1Hook: { answered: "heart" } }
      : {}),
    dialogueChoices: Object.fromEntries(
      Object.entries(talkRecord(memory.dialogueChoices)).filter(([, v]) => typeof v === "string"),
    ),
  }
  return {
    npcId,
    mapId: input.mapId,
    locationId: input.locationId,
    timeOfDay: clock.time,
    memory: JSON.parse(JSON.stringify(snapshot)) as TalkRecord,
  }
}
