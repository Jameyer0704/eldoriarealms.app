import type { NpcBondFields, NpcMemoryEntry, RomanceStage } from "./types"

const STAGES = new Set<RomanceStage>([
  "stranger",
  "acquaintance",
  "friend",
  "spark",
  "confidant",
  "beloved",
])

function parseStage(raw: unknown): RomanceStage {
  if (typeof raw === "string" && STAGES.has(raw as RomanceStage)) return raw as RomanceStage
  return "stranger"
}

function parseMemory(raw: unknown): NpcMemoryEntry[] {
  if (!Array.isArray(raw)) return []
  const out: NpcMemoryEntry[] = []
  for (const item of raw) {
    if (!item || typeof item !== "object") continue
    const e = item as NpcMemoryEntry
    if (typeof e.id !== "string" || typeof e.npcId !== "string" || typeof e.text !== "string") continue
    if (typeof e.turn !== "number" || !Number.isFinite(e.turn)) continue
    const weight = e.weight === 2 || e.weight === 3 ? e.weight : 1
    out.push({
      id: e.id.slice(0, 48),
      turn: Math.trunc(e.turn),
      npcId: e.npcId,
      kind: e.kind,
      text: e.text.slice(0, 100),
      weight,
    })
  }
  return out.slice(-12)
}

function parseStringList(raw: unknown, cap: number): string[] {
  if (!Array.isArray(raw)) return []
  return raw
    .filter((x) => typeof x === "string")
    .map((x) => x.slice(0, 48))
    .slice(0, cap)
}

export function bondDefaultsFromRaw(raw: object | undefined): Required<
  Pick<
    NpcBondFields,
    "stage" | "stageTurn" | "giftsReceived" | "memory" | "milestoneScenesSeen" | "affinityFromGifts"
  >
> &
  NpcBondFields {
  const o = (raw ?? {}) as Record<string, unknown>
  return {
    stage: parseStage(o.stage),
    stageTurn: typeof o.stageTurn === "number" ? Math.max(0, Math.trunc(o.stageTurn)) : 0,
    lastGiftTurn:
      typeof o.lastGiftTurn === "number" ? Math.max(0, Math.trunc(o.lastGiftTurn)) : undefined,
    lastGiftDay:
      typeof o.lastGiftDay === "number" ? Math.max(0, Math.trunc(o.lastGiftDay)) : undefined,
    giftsReceived: parseStringList(o.giftsReceived, 24),
    memory: parseMemory(o.memory),
    milestoneScenesSeen: parseStringList(o.milestoneScenesSeen, 12),
    romanceDeclined: o.romanceDeclined === true ? true : undefined,
    metTurns: typeof o.metTurns === "number" ? Math.max(0, Math.trunc(o.metTurns)) : undefined,
    affinityFromGifts:
      typeof o.affinityFromGifts === "number"
        ? Math.max(0, Math.min(10, Math.trunc(o.affinityFromGifts)))
        : 0,
  }
}