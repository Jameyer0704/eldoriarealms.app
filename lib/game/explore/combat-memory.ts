import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { bossById } from "@/lib/game/bosses/catalog"
import { mergeQuestFlags } from "@/lib/game/quests/progress"

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function parseExploreCombatState(raw: unknown): ExploreCombatPhase | null {
  if (!isRecord(raw)) return null
  if (raw.status !== "active" && raw.status !== "victory" && raw.status !== "defeat" && raw.status !== "fled") {
    return null
  }
  if (typeof raw.encounterId !== "string" || typeof raw.locationId !== "string") return null
  if (!Array.isArray(raw.order) || !Array.isArray(raw.fighters)) return null

  const fighters = raw.fighters
    .map((f) => (isRecord(f) ? f : null))
    .filter(Boolean) as Record<string, unknown>[]

  if (!fighters.length) return null

  const parsedFighters = fighters.map((f) => ({
    id: String(f.id),
    name: String(f.name ?? "Foe"),
    team: f.team === "player" ? ("player" as const) : ("enemy" as const),
    cell: {
      row: Number(f.cell && isRecord(f.cell) ? f.cell.row : 0),
      col: Number(f.cell && isRecord(f.cell) ? f.cell.col : 0),
    },
    ac: Number(f.ac ?? 10),
    maxHp: Number(f.maxHp ?? 1),
    hp: Number(f.hp ?? 1),
    initiative: Number(f.initiative ?? 0),
    dexMod: Number(f.dexMod ?? 0),
    attackBonus: Number(f.attackBonus ?? 0),
    damageExpr: String(f.damageExpr ?? "1d4"),
    bossId: typeof f.bossId === "string" ? f.bossId : undefined,
    enemyTemplateId: typeof f.enemyTemplateId === "string" ? f.enemyTemplateId : undefined,
    canTalk: f.canTalk === true,
  }))

  return {
    encounterId: raw.encounterId,
    locationId: raw.locationId,
    round: Number(raw.round ?? 1),
    turnIndex: Number(raw.turnIndex ?? 0),
    order: raw.order.filter((x): x is string => typeof x === "string"),
    fighters: parsedFighters,
    bossDef: undefined,
    clientTurn: Number(raw.clientTurn ?? 0),
    seed: String(raw.seed ?? raw.encounterId),
    movementRemaining: Number(raw.movementRemaining ?? 6),
    actionRemaining: Number(raw.actionRemaining ?? 1),
    bonusActionRemaining: Number(raw.bonusActionRemaining ?? 0),
    reactionAvailable: raw.reactionAvailable !== false,
    playerSecondWindUsed: raw.playerSecondWindUsed === true,
    status: raw.status,
    initiativeKey: String(raw.initiativeKey ?? raw.seed ?? raw.encounterId),
  }
}

export function serializeExploreCombatState(combat: ExploreCombatPhase): Record<string, unknown> {
  const { bossDef: _b, ...rest } = combat
  return { ...rest }
}

export function readCombatFromMemory(memory: unknown): ExploreCombatPhase | null {
  if (!isRecord(memory)) return null
  const explore = memory.explore
  if (!isRecord(explore)) return null
  return parseExploreCombatState(explore.combat)
}

/** A won boss fight writes its story flag before the combat block is cleared. */
export function recordBossVictoryFlags(
  memory: Record<string, unknown>,
  combat: ExploreCombatPhase | null,
): void {
  if (combat?.status !== "victory") return
  const flags: string[] = []
  for (const fighter of combat.fighters) {
    if (fighter.team !== "enemy" || fighter.hp > 0 || !fighter.bossId) continue
    const flag = bossById(fighter.bossId)?.storyFlags[0]
    if (flag) flags.push(flag)
  }
  if (flags.length) memory.questFlags = mergeQuestFlags(memory, flags)
}

export function writeCombatToMemory(memory: Record<string, unknown>, combat: ExploreCombatPhase | null): void {
  const explore = isRecord(memory.explore) ? { ...memory.explore } : {}
  if (combat && combat.status === "active") {
    explore.combat = serializeExploreCombatState(combat)
  } else {
    delete explore.combat
  }
  memory.explore = explore
}