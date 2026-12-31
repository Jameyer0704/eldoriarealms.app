import harborLocations from "@/content/eldoria/locations/batch-01-harbor.json"
import rivervaleLocations from "@/content/eldoria/locations/batch-02-rivervale.json"
import harborQuests from "@/content/eldoria/quests/batch-01-harbor.json"
import rivervaleQuests from "@/content/eldoria/quests/batch-02-rivervale.json"
import { lookupNpc } from "@/lib/content/npcs"
import { readQuestProgress } from "@/lib/game/quests/progress"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { localNpcIdentityById } from "@/lib/world/cast/supporting-npcs"
import { canonicalHotspotId, canonicalNpcId } from "@/lib/world2d/hotspot-ids"
import { normalizeNpcIdForSprite } from "@/lib/world2d/sprites-v1"

export type NpcActiveQuest = {
  id: string
  title: string
  stepId?: string
}

export type NpcTalkContext = {
  /** PG-13 line shown first when this conversation starts a quest. */
  authoredGreeting?: import("@/lib/world2d/npc/dialogue-request").NpcAuthoredDialogue
  /** Snapshot captured when the player starts talking; resolved by the server. */
  dialogueRequest?: import("@/lib/world2d/npc/dialogue-request").NpcDialogueRequest
  npc_id: string
  name: string
  role: string
  lore: string
  mapId: string
  locationId: string
  locationName: string
  activeQuest: NpcActiveQuest | null
  hotspotId?: string
  /** Alias of npc_id for hosts that read camelCase. */
  npcId?: string
  persona?: string
  memoryLines?: string[]
  relationship?: {
    affinity: number
    approval: number
    trust: number
    tension: number
    stage?: string
  }
  bark?: string
  age?: number | null
  romanceable?: boolean
  mature?: boolean
}

type LocationRow = {
  id: string
  name?: string
  lore?: string
  description?: string
  npc_ids?: string[]
}

type QuestRow = {
  id: string
  title?: string
  giver_npc_id?: string
  steps?: Array<{ id: string; npc_ids?: string[]; complete_when?: { npc_id?: string } }>
}

const LOCATION_ROWS: LocationRow[] = [
  ...(harborLocations as LocationRow[]),
  ...(rivervaleLocations as LocationRow[]),
]

const QUEST_ROWS: QuestRow[] = [...(harborQuests as QuestRow[]), ...(rivervaleQuests as QuestRow[])]

const LOCAL_NPC_ALIASES: Record<string, string> = Object.assign(Object.create(null), {
  "gran-hesk": "gran_innkeep",
  gran_hesk: "gran_innkeep",
  "prior-aldrin": "prior_aldrin",
})

function safeLookup(id: string) {
  try {
    return lookupNpc(id)
  } catch {
    return undefined
  }
}

export function resolveNpcContentId(npcId: string): string {
  const kebab = normalizeNpcIdForSprite(npcId)
  if (Object.hasOwn(LOCAL_NPC_ALIASES, kebab)) return LOCAL_NPC_ALIASES[kebab]!
  if (Object.hasOwn(LOCAL_NPC_ALIASES, npcId)) return LOCAL_NPC_ALIASES[npcId]!
  return resolveCastNpcId(npcId)
}

function locationRow(locationId: string): LocationRow | undefined {
  const dashed = locationId.replaceAll("_", "-")
  const underscored = locationId.replaceAll("-", "_")
  return LOCATION_ROWS.find((row) => row.id === locationId || row.id === dashed || row.id === underscored)
}

function npcIdsMatch(a: string, b: string): boolean {
  return normalizeNpcIdForSprite(a) === normalizeNpcIdForSprite(b) || resolveNpcContentId(a) === resolveNpcContentId(b)
}

function questInvolvesNpc(quest: QuestRow, npcId: string): boolean {
  if (quest.giver_npc_id && npcIdsMatch(quest.giver_npc_id, npcId)) return true
  for (const step of quest.steps ?? []) {
    if ((step.npc_ids ?? []).some((id) => npcIdsMatch(id, npcId))) return true
    if (step.complete_when?.npc_id && npcIdsMatch(step.complete_when.npc_id, npcId)) return true
  }
  return false
}

export function activeQuestForNpc(memory: unknown, npcId: string): NpcActiveQuest | null {
  const progress = readQuestProgress(memory)
  const active = progress.filter((p) => p.status === "active")
  for (const row of active) {
    const quest = QUEST_ROWS.find((q) => q.id === row.questId)
    if (!quest) continue
    if (!questInvolvesNpc(quest, npcId)) continue
    return {
      id: quest.id,
      title: quest.title ?? quest.id,
      stepId: row.currentStepIds[0],
    }
  }
  return null
}

export function buildNpcTalkContext(input: {
  npcId: string
  mapId: string
  locationId: string
  memory?: unknown
  hotspotId?: string
}): NpcTalkContext {
  const npcId = canonicalNpcId(input.npcId)
  const contentId = resolveNpcContentId(npcId)
  const cast = npcDefinitionById(contentId) ?? npcDefinitionById(input.npcId)
  const library = safeLookup(contentId) ?? safeLookup(input.npcId.replaceAll("-", "_"))
  const local = cast ? undefined : (localNpcIdentityById(npcId) ?? localNpcIdentityById(contentId))
  const loc = locationRow(input.locationId)
  const name = cast?.name ?? local?.name ?? library?.name ?? input.npcId.replaceAll("-", " ")
  // Voice and persona describe how to write a character; they are not a player-facing role.
  const role = cast?.role ?? local?.role ?? "local"
  const loreParts = [
    cast?.want ?? local?.want,
    cast?.voice ?? local?.voice,
    library?.sensory,
    loc?.lore ?? loc?.description,
  ].filter((part): part is string => Boolean(part && part.trim()))
  const memoryRoot =
    input.memory && typeof input.memory === "object" ? (input.memory as Record<string, unknown>) : null
  const memoryRows = [
    ...(Array.isArray(memoryRoot?.npcs) ? memoryRoot.npcs : []),
    ...(Array.isArray(memoryRoot?.companions) ? memoryRoot.companions : []),
  ]
  const memoryNpc = memoryRows.find((row) => {
    if (!row || typeof row !== "object") return false
    const id = String((row as { id?: string }).id ?? "")
    return id === contentId || id === npcId || resolveNpcContentId(id) === contentId
  }) as
    | {
        affection?: number
        trust?: number
        tension?: number
        stage?: string
        memory?: Array<{ text?: string }>
      }
    | undefined
  const affinity = typeof memoryNpc?.affection === "number" ? memoryNpc.affection : 0
  const memoryLines = (memoryNpc?.memory ?? [])
    .map((entry) => entry.text)
    .filter((text): text is string => typeof text === "string" && text.trim().length > 0)
    .slice(-3)
  return {
    npc_id: npcId,
    name,
    role,
    lore: loreParts.join(" "),
    mapId: input.mapId,
    locationId: input.locationId,
    locationName: loc?.name ?? input.locationId,
    activeQuest: activeQuestForNpc(input.memory, npcId),
    npcId,
    persona: cast?.voice ?? local?.voice ?? role,
    memoryLines,
    relationship: {
      affinity,
      approval: affinity,
      trust: typeof memoryNpc?.trust === "number" ? memoryNpc.trust : 0,
      tension: typeof memoryNpc?.tension === "number" ? memoryNpc.tension : 0,
      stage: memoryNpc?.stage,
    },
    age: typeof cast?.age === "number" ? cast.age : null,
    romanceable: Boolean(cast?.romanceable),
    mature: false,
    ...(input.hotspotId ? { hotspotId: canonicalHotspotId(input.hotspotId) } : {}),
  }
}
