import type { RomanceStage } from "./types"

export const RELATIONSHIP_SAVE_VERSION = 1 as const

export type RelationshipCompanionSave = {
  npcId: string
  affinity: number
  approval: number
  trust: number
  tension: number
  stage: RomanceStage
  giftsReceived: string[]
  milestonesUnlocked: string[]
  following: boolean
  recruited: boolean
}

/** Serializable relationship blob. Codex save/load owns storage. */
export type RelationshipSaveV1 = {
  version: typeof RELATIONSHIP_SAVE_VERSION
  clockDay: number
  companions: RelationshipCompanionSave[]
}

const STAGES = new Set<RomanceStage>([
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
])

function clampMeter(value: unknown, max: number, min = 0): number {
  if (typeof value !== "number" || !Number.isFinite(value)) return 0
  return Math.max(min, Math.min(max, Math.trunc(value)))
}

function stringList(raw: unknown, cap: number): string[] {
  if (!Array.isArray(raw)) return []
  return raw.filter((item): item is string => typeof item === "string").map((item) => item.slice(0, 48)).slice(0, cap)
}

function parseStage(raw: unknown): RomanceStage {
  return typeof raw === "string" && STAGES.has(raw as RomanceStage) ? (raw as RomanceStage) : "stranger"
}

export function serializeRelationshipState(input: {
  clockDay: number
  companions: RelationshipCompanionSave[]
}): RelationshipSaveV1 {
  return {
    version: RELATIONSHIP_SAVE_VERSION,
    clockDay: Math.max(1, Math.trunc(input.clockDay) || 1),
    companions: input.companions.map((row) => ({
      npcId: row.npcId,
      affinity: clampMeter(row.affinity, 10, -3),
      approval: clampMeter(row.approval, 10, -3),
      trust: clampMeter(row.trust, 10),
      tension: clampMeter(row.tension, 5),
      stage: parseStage(row.stage),
      giftsReceived: stringList(row.giftsReceived, 24),
      milestonesUnlocked: stringList(row.milestonesUnlocked, 12),
      following: row.following === true,
      recruited: row.recruited === true,
    })),
  }
}

export function hydrateRelationshipState(raw: unknown): RelationshipSaveV1 {
  if (!raw || typeof raw !== "object") {
    return { version: RELATIONSHIP_SAVE_VERSION, clockDay: 1, companions: [] }
  }
  const o = raw as Record<string, unknown>
  if (o.version !== RELATIONSHIP_SAVE_VERSION) {
    return { version: RELATIONSHIP_SAVE_VERSION, clockDay: 1, companions: [] }
  }
  const companions = Array.isArray(o.companions)
    ? o.companions.flatMap((row) => {
        if (!row || typeof row !== "object") return []
        const c = row as Record<string, unknown>
        if (typeof c.npcId !== "string" || !c.npcId) return []
        return [
          {
            npcId: c.npcId,
            affinity: clampMeter(c.affinity, 10, -3),
            approval: clampMeter(c.approval ?? c.affinity, 10, -3),
            trust: clampMeter(c.trust, 10),
            tension: clampMeter(c.tension, 5),
            stage: parseStage(c.stage),
            giftsReceived: stringList(c.giftsReceived, 24),
            milestonesUnlocked: stringList(c.milestonesUnlocked, 12),
            following: c.following === true,
            recruited: c.recruited === true,
          },
        ]
      })
    : []
  return {
    version: RELATIONSHIP_SAVE_VERSION,
    clockDay: typeof o.clockDay === "number" && o.clockDay >= 1 ? Math.trunc(o.clockDay) : 1,
    companions,
  }
}
