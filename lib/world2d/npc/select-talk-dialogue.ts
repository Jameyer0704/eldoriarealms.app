import "server-only"
import {
  loadAuthoredDialogue,
  loadAuthoredLocations,
  loadAuthoredQuests,
} from "@/lib/content/authored"
import { loadQuestPack } from "@/lib/game/quests/pack"
import { activeQuestStepInvolvesNpc, questStartInvolvesNpc } from "./active-quest-talk"
import type { StoryMemory } from "@/lib/game/story-memory"
import { playerDialogueText } from "./player-dialogue"
import { readWorldClock } from "@/lib/game/world-clock"
import {
  talkDialogueNpcId,
  talkList,
  talkRecord,
  type TalkRecord,
  type NpcAuthoredDialogue,
  type NpcDialogueResponse,
  type NpcDialogueRequest,
} from "./dialogue-request"

function load(contentRoot?: string) {
  const options = contentRoot ? { contentRoot } : undefined
  const pack = loadQuestPack(options)
  const givers = new Map<string, string>()
  for (const quest of loadAuthoredQuests(options)) {
    const def = pack.defById(quest.id)
    if (def && quest.rating === "pg13" && quest.giver_npc_id)
      givers.set(def.id, quest.giver_npc_id)
  }
  return {
    pack,
    givers,
    records: new Map(loadAuthoredDialogue(options).map((row) => [row.id, row])),
    locations: loadAuthoredLocations(options),
  }
}

let productionContent: ReturnType<typeof load> | undefined
const normalize = (id: string) => id.replaceAll("_", "-")

/** Select one safe greeting or idle line for the 2D talk panel. */
export function selectNpcTalkDialogue(
  input: NpcDialogueRequest,
  options?: { contentRoot?: string; includeQuestNarration?: false },
): NpcAuthoredDialogue | null
export function selectNpcTalkDialogue(
  input: NpcDialogueRequest,
  options: { contentRoot?: string; includeQuestNarration: true },
): NpcDialogueResponse
export function selectNpcTalkDialogue(
  input: NpcDialogueRequest,
  options?: { contentRoot?: string; includeQuestNarration?: boolean },
): NpcDialogueResponse {
  if (!input || typeof input !== "object") return null
  if (
    typeof input.npcId !== "string" ||
    typeof input.locationId !== "string" ||
    typeof input.mapId !== "string" ||
    input.npcId.length > 200 ||
    input.locationId.length > 200 ||
    input.mapId.length > 200
  )
    return null
  const npcId = talkDialogueNpcId(input.npcId)
  if (!npcId) return null

  let content: ReturnType<typeof load>
  if (!options?.contentRoot && process.env.NODE_ENV === "production") {
    productionContent ??= load()
    content = productionContent
  } else content = load(options?.contentRoot)

  const { pack, records, locations } = content
  const raw = talkRecord(input.memory)
  const world = talkRecord(raw.world)
  const normalizeActors = (value: unknown) =>
    talkList(value)
      .map(talkRecord)
      .filter((row) => talkDialogueNpcId(row.id) === npcId)
      .map((row) => ({
        ...row,
        id: npcId,
        affection: typeof row.affection === "number" ? row.affection : 0,
      }))
  const npcs: TalkRecord[] = normalizeActors(raw.npcs)
  const companions = normalizeActors(raw.companions)
  // The 2D map also allows talking to locals absent from older saves.
  // Use a neutral, temporary actor without changing the saved roster.
  if (!npcs.length && !companions.length) {
    npcs.push({ id: npcId, affection: 0, stage: "stranger", romanceable: false })
  }
  const timeOfDay =
    typeof input.timeOfDay === "string" && input.timeOfDay
      ? input.timeOfDay
      : readWorldClock(raw).time
  const locationId = input.locationId || input.mapId
  const location = locations.find((row) => normalize(row.id) === normalize(locationId))
  const regionId =
    (typeof location?.region === "string" && location.region) ||
    input.mapId.replaceAll("_", "-")
  const memory = {
    npcs,
    companions,
    questProgress: talkList(raw.questProgress),
    quests: talkList(raw.quests),
    questFlags: raw.questFlags ?? [],
    dialogueChoices: {
      ...Object.fromEntries(
        Object.entries(talkRecord(raw.dialogueChoices)).filter(
          ([, value]) => typeof value === "string",
        ),
      ),
    },
    scene: { timeOfDay },
    world: {
      deadNpcIds: talkList(world.deadNpcIds).map(talkDialogueNpcId),
      worldFlags: talkRecord(world.worldFlags),
      currentLocationId: locationId,
    },
  } as unknown as StoryMemory

  // Active and starting quests both show the greeting first, then use the narrator.
  const activeQuest = activeQuestStepInvolvesNpc(npcId, input.memory, pack)
  const startsQuest =
    !activeQuest &&
    questStartInvolvesNpc(npcId, input.memory, pack, {
      locationId,
      regionId,
      timeOfDay,
      givers: content.givers,
    })
  const needsNarrator = activeQuest || startsQuest
  if (needsNarrator && !options?.includeQuestNarration) return null

  const base = {
    memory,
    npcId,
    presentNpcIds: [npcId],
    locationId,
    regionId,
    timeOfDay,
    matureMode: false,
  }
  const candidates = [
    ...pack.dialogueFor({ ...base, context: "greeting" }),
    ...pack.dialogueFor({ ...base, context: "idle" }),
  ]
    .filter((candidate) => {
      const row = records.get(candidate.id)
      return (
        row?.rating === "pg13" &&
        row.conditions?.mature_mode !== true &&
        !row.conditions?.explicit_text_gate
      )
    })
    .map((candidate, order) => {
      const row = records.get(candidate.id)!
      const opening: string[] = []
      for (const line of candidate.lines) {
        if (line.speaker !== "npc") break
        const text = playerDialogueText(line.text)
        if (text) opening.push(text)
      }
      const hook = row.conditions?.hide_when_quest_complete
      const priority =
        typeof hook === "string" && hook.trim()
          ? 0
          : typeof row.conditions?.location_id === "string"
            ? candidate.context === "greeting"
              ? 1
              : 3
            : candidate.context === "greeting"
              ? 2
              : 4
      return {
        order,
        priority,
        dialogue: { id: candidate.id, context: candidate.context, text: opening.join("\n\n") },
      }
    })
    .filter((candidate) => candidate.dialogue.text.trim().length > 0)
  candidates.sort((a, b) => a.priority - b.priority || a.order - b.order)
  const selected = candidates[0]?.dialogue ?? null
  if (needsNarrator) {
    return selected
      ? { ...selected, narrator: activeQuest ? ("quest-active" as const) : ("quest-start" as const) }
      : { text: "", narrator: "quest" as const }
  }
  return selected
}
