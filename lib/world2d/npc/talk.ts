import { applyCompanionJealousy } from "@/lib/game/bonds/companion-romance"
import { applyCompanionTalk, romanceCompanionById } from "@/lib/game/bonds/companions"
import type { RomanceStage } from "@/lib/game/bonds/types"
import { readWorldClock, type WorldClock } from "@/lib/game/world-clock"
import { resolveCastNpcId } from "@/lib/world/cast/content-ids"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { UNSEEDED_NPC_REFERENCE_IDS } from "@/lib/world/cast/supporting-npcs"
import { buildNpcTalkContext, resolveNpcContentId, type NpcTalkContext } from "@/lib/world2d/npc/context"
import { buildNpcDialogueRequest } from "@/lib/world2d/npc/dialogue-request"
import { barkLineForNpc } from "@/lib/world2d/npc/schedule"
import { canonicalNpcId } from "@/lib/world2d/hotspot-ids"

export type NpcRelationshipSnapshot = {
  affinity: number
  approval: number
  trust: number
  tension: number
  stage: RomanceStage
}

export type NpcTalkPayload = NpcTalkContext & {
  persona: string
  memoryLines: string[]
  relationship: NpcRelationshipSnapshot
  bark: string
  age: number | null
  romanceable: boolean
  mature: false
}

type MemoryNpc = {
  id?: string
  name?: string
  affection?: number
  trust?: number
  tension?: number
  stage?: RomanceStage
  romanceable?: boolean
  memory?: Array<{ text?: string }>
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === "object" ? (value as Record<string, unknown>) : null
}

function memoryNpcs(memory: unknown): MemoryNpc[] {
  const root = asRecord(memory)
  if (!root) return []
  const rows = [...(Array.isArray(root.npcs) ? root.npcs : []), ...(Array.isArray(root.companions) ? root.companions : [])]
  return rows.filter((row): row is MemoryNpc => !!row && typeof row === "object")
}

function findMemoryNpc(memory: unknown, npcId: string): MemoryNpc | undefined {
  const contentId = resolveNpcContentId(npcId)
  const castId = resolveCastNpcId(npcId)
  return memoryNpcs(memory).find((row) => {
    const id = String(row.id ?? "")
    return id === npcId || id === contentId || id === castId || resolveCastNpcId(id) === castId
  })
}

function relationshipFromMemory(memory: unknown, npcId: string): NpcRelationshipSnapshot {
  const row = findMemoryNpc(memory, npcId)
  const affinity = typeof row?.affection === "number" ? row.affection : 0
  return {
    affinity,
    approval: affinity,
    trust: typeof row?.trust === "number" ? row.trust : 0,
    tension: typeof row?.tension === "number" ? row.tension : 0,
    stage: row?.stage ?? "stranger",
  }
}

export function beginNpcTalk(input: {
  npcId: string
  mapId: string
  locationId: string
  memory?: unknown
  hotspotId?: string
  clock?: WorldClock
}): { context: NpcTalkPayload; bond: ReturnType<typeof applyCompanionTalk> } {
  const clock = input.clock ?? readWorldClock(asRecord(input.memory) ?? undefined)
  const base = buildNpcTalkContext(input)
  const cast = npcDefinitionById(resolveNpcContentId(input.npcId)) ?? npcDefinitionById(input.npcId)
  const companion = romanceCompanionById(input.npcId) ?? romanceCompanionById(resolveNpcContentId(input.npcId))
  const relationship = relationshipFromMemory(input.memory, input.npcId)
  const memoryLines = (findMemoryNpc(input.memory, input.npcId)?.memory ?? [])
    .map((entry) => entry.text)
    .filter((text): text is string => typeof text === "string" && text.trim().length > 0)
    .slice(-3)
  const persona = companion?.personality ?? cast?.voice ?? base.role
  const bond = applyCompanionTalk({
    npcId: companion?.id ?? resolveNpcContentId(input.npcId),
    meters: {
      affinity: relationship.affinity,
      trust: relationship.trust,
      tension: relationship.tension,
    },
    stage: relationship.stage,
    day: clock.day,
    giftsReceived: [],
    affinityFromGifts: 0,
  })
  const context: NpcTalkPayload = {
    ...base,
    lore: [base.lore, persona, memoryLines.join(" ")].filter(Boolean).join(" "),
    persona,
    memoryLines,
    relationship,
    bark: barkLineForNpc(input.npcId, clock, relationship.affinity),
    age: companion?.age ?? cast?.age ?? null,
    romanceable: companion?.romanceable ?? Boolean(cast?.romanceable),
    mature: false,
    dialogueRequest: buildNpcDialogueRequest({
      npcId: base.npc_id,
      mapId: input.mapId,
      locationId: input.locationId,
      memory: input.memory,
      clock,
    }),
  }
  return { context, bond }
}

type MutableNpcRow = {
  id?: string
  name?: string
  role?: string
  voice?: string
  want?: string
  secret?: string
  gender?: string
  romanceable?: boolean
  affection?: number
  trust?: number
  tension?: number
  stage?: RomanceStage
  disposition?: string
  lastSeen?: string
}

function rowsOf(memory: Record<string, unknown>, key: "npcs" | "companions"): MutableNpcRow[] {
  const raw = memory[key]
  return Array.isArray(raw) ? (raw as MutableNpcRow[]) : []
}

function rowMatches(row: MutableNpcRow, npcId: string): boolean {
  const id = String(row.id ?? "")
  if (!id) return false
  const contentId = resolveNpcContentId(npcId)
  const castId = resolveCastNpcId(npcId)
  return (
    id === npcId ||
    id === contentId ||
    id === castId ||
    canonicalNpcId(id) === canonicalNpcId(npcId) ||
    resolveCastNpcId(id) === castId
  )
}

function writeBondOntoRow(row: MutableNpcRow, bond: ReturnType<typeof applyCompanionTalk>): void {
  row.affection = bond.meters.affinity
  row.trust = bond.meters.trust
  row.tension = bond.meters.tension
}

/**
 * Apply a talk kindness beat onto in-session story memory.
 * Codex save/load still owns durable storage via RelationshipSaveV1.
 */
export function applyTalkBondToMemory(
  memory: unknown,
  npcId: string,
  bond: ReturnType<typeof applyCompanionTalk>,
): void {
  const root = asRecord(memory)
  if (!root || !bond.applied) return
  const lists: Array<"npcs" | "companions"> = ["npcs", "companions"]
  let wrote = false
  for (const key of lists) {
    for (const row of rowsOf(root, key)) {
      if (!rowMatches(row, npcId)) continue
      writeBondOntoRow(row, bond)
      wrote = true
    }
  }
  applyJealousyToMemory(root, npcId)
  if (wrote) return
  const cast = npcDefinitionById(resolveNpcContentId(npcId)) ?? npcDefinitionById(npcId)
  const companion = romanceCompanionById(npcId) ?? romanceCompanionById(resolveNpcContentId(npcId))
  // Only registered identities get a new story-memory row. Unknown ids and
  // Harbor locals outside the roster (e.g. mara) must not create phantom rows.
  if (!cast && !companion) return
  if (cast && UNSEEDED_NPC_REFERENCE_IDS.has(cast.id)) return
  const npcs = rowsOf(root, "npcs")
  npcs.push({
    id: companion?.id ?? cast?.id ?? resolveNpcContentId(npcId),
    name: companion?.name ?? cast?.name ?? npcId,
    role: cast?.role ?? "local",
    voice: cast?.voice ?? companion?.personality ?? "",
    want: cast?.want ?? "",
    secret: cast?.secret ?? "",
    gender: cast?.gender ?? "man",
    romanceable: companion?.romanceable ?? Boolean(cast?.romanceable),
    affection: bond.meters.affinity,
    trust: bond.meters.trust,
    tension: bond.meters.tension,
    stage: "stranger",
    disposition: "curious",
    lastSeen: "",
  })
  root.npcs = npcs
  applyJealousyToMemory(root, npcId)
}

function applyJealousyToMemory(root: Record<string, unknown>, focusNpcId: string): void {
  const rows = [...rowsOf(root, "npcs"), ...rowsOf(root, "companions")]
  const next = applyCompanionJealousy({
    focusNpcId,
    companions: rows.map((row) => ({
      npcId: String(row.id ?? ""),
      affinity: typeof row.affection === "number" ? row.affection : 0,
      trust: typeof row.trust === "number" ? row.trust : 0,
      tension: typeof row.tension === "number" ? row.tension : 0,
      stage: row.stage ?? "stranger",
    })),
  })
  for (const row of rows) {
    const updated = next.find((item) => item.npcId === String(row.id ?? ""))
    if (!updated) continue
    row.tension = updated.tension
    row.affection = updated.affinity
    row.trust = updated.trust
  }
}

/** Talk handoff used by the 2D host: persona payload plus affinity write-back. */
export function commitNpcTalk(input: {
  npcId: string
  mapId: string
  locationId: string
  memory?: unknown
  hotspotId?: string
  clock?: WorldClock
}): NpcTalkPayload {
  const result = beginNpcTalk(input)
  applyTalkBondToMemory(input.memory, input.npcId, result.bond)
  return result.context
}
