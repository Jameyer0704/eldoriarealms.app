import { bossById } from "@/lib/game/bosses"
import { combatSaveSchema, type ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { mergeQuestFlags } from "@/lib/game/quests/progress"

function isRecord(v: unknown): v is Record<string, unknown> {
  return typeof v === "object" && v !== null && !Array.isArray(v)
}

export function parseExploreCombatState(raw: unknown): ExploreCombatPhase | null {
  if (!isRecord(raw)) return null
  const parsed = combatSaveSchema.safeParse(raw)
  if (!parsed.success) return null
  const combat = parsed.data
  const { fighters, order, turnIndex } = combat
  const ids = new Set(fighters.map((f) => f.id))
  if (
    turnIndex >= order.length ||
    order.length !== fighters.length ||
    ids.size !== fighters.length ||
    new Set(order).size !== order.length ||
    order.some((id) => !ids.has(id))
  )
    return null
  if (
    fighters.filter((f) => f.team === "player").length !== 1 ||
    fighters.some((f) => f.hp > f.maxHp)
  )
    return null
  if (combat.status === "active") {
    if (!fighters.some((f) => f.team === "enemy" && f.hp > 0)) return null
    if (!fighters.some((f) => f.team === "player" && f.hp > 0)) return null
  }
  const bossId = fighters.find((f) => f.bossId)?.bossId
  return { ...combat, bossDef: bossId ? bossById(bossId) : undefined }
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

/** Legacy browser snapshots lack an owner and cannot be used to claim rewards. */
export function activeEncounter(memory: unknown) {
  const combat = readCombatFromMemory(memory)
  return combat?.status === "active" && combat.ownerPlayerId ? combat : null
}
