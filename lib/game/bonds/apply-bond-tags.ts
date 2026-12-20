import { syncRelationshipRevealFlags } from "@/lib/game/location-reveal-flags"
import type { StoryMemory, StoryMemoryCompanion, StoryMemoryNpc } from "@/lib/game/story-memory"
import { syncRelationshipJournal } from "@/lib/game/relationship-arcs"
import { applyBondEvent } from "./apply-bond-event"
import { bondDefaultsFromRaw } from "./defaults"
import { memoryTextForKind, appendMemoryEntry } from "./memory-entries"
import { nextRomanceStage } from "./stage-gates"
import type { NpcEventKind, ParsedBondTag } from "./types"

export interface ApplyBondTagsOptions {
  day: number
  turn: number
  presentNpcIds: string[]
}

function isBlockingKind(kind: string): boolean {
  return kind === "betrayed" || kind === "boundary_crossed"
}

type Row = StoryMemoryNpc | StoryMemoryCompanion

function updateRow<T extends Row>(row: T, turn: number, tag: ParsedBondTag, day: number): T {
  const bond = bondDefaultsFromRaw(row)
  const romanceable = "romanceable" in row ? row.romanceable : false
  const result = applyBondEvent({
    npcId: row.id,
    kind: tag.kind,
    meters: {
      affinity: row.affection,
      trust: row.trust ?? 0,
      tension: row.tension ?? 0,
    },
    stage: bond.stage,
    romanceable,
    day,
    lastGiftDay: bond.lastGiftDay,
    giftsReceived: bond.giftsReceived,
    affinityFromGifts: bond.affinityFromGifts,
  })
  if (!result.applied) return row

  const kind = tag.kind as NpcEventKind
  const entry = {
    id: `${row.id}:${turn}:${tag.kind}`,
    turn,
    npcId: row.id,
    kind,
    text: memoryTextForKind(kind, row.name),
    weight: kind === "betrayed" || kind === "confided" ? (3 as const) : (2 as const),
  }
  const memoryEntries = appendMemoryEntry(bond.memory, entry)
  const metTurns = (bond.metTurns ?? 0) + 1
  const blocked = isBlockingKind(tag.kind)
  const secretShared =
    bond.memory.some((m) => m.weight === 3) ||
    kind === "confided" ||
    kind === "kept_secret"
  const nextStage = nextRomanceStage(bond.stage, {
    affection: result.meters.affinity,
    trust: result.meters.trust,
    tension: result.meters.tension,
    metTurns,
    romanceable,
    romanceDeclined: bond.romanceDeclined,
    secretShared,
    blockedThisTurn: blocked,
  })

  const updated = {
    ...row,
    affection: result.meters.affinity,
    trust: result.meters.trust,
    tension: result.meters.tension,
    stage: nextStage,
    stageTurn: nextStage !== bond.stage ? turn : bond.stageTurn,
    giftsReceived: result.giftsReceived,
    memory: memoryEntries,
    metTurns,
    affinityFromGifts: result.affinityFromGifts,
  }
  if (result.lastGiftDay !== undefined) {
    ;(updated as { lastGiftDay?: number }).lastGiftDay = result.lastGiftDay
  }
  return updated as T
}

export function applyBondTagsToMemory(
  memory: StoryMemory,
  bondEvents: ParsedBondTag[],
  options: ApplyBondTagsOptions,
): StoryMemory {
  if (bondEvents.length === 0) return memory
  const present = new Set(options.presentNpcIds.map((id) => id.toLowerCase()))

  let npcs = memory.npcs
  let companions = memory.companions
  for (const tag of bondEvents) {
    if (!present.has(tag.npcId)) continue
    npcs = npcs.map((n) => (n.id === tag.npcId ? updateRow(n, options.turn, tag, options.day) : n))
    companions = companions.map((c) =>
      c.id === tag.npcId ? updateRow(c, options.turn, tag, options.day) : c,
    )
  }
  const next = syncRelationshipRevealFlags({ ...memory, npcs, companions })
  return syncRelationshipJournal(next)
}