import { bossById } from "@/lib/game/bosses"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import {
  encounterIdFor,
  enemySpawnCells,
  enemyTemplate,
  fightersFromBoss,
  fightersFromTemplate,
  HARBOR_VAULTS_BOSS_ARENA,
  resolveBossForScene,
} from "@/lib/game/explore/combat-encounters"
import { freshTurnEconomy, rollFighterInitiatives, sortInitiativeOrder } from "@/lib/game/explore/combat-initiative"
import type {
  CombatActionResult,
  CombatStartInput,
  ExploreCombatPhase,
  EngineEffect,
} from "@/lib/game/explore/combat-types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { normToWalkCell } from "@/lib/game/explore/walk-grid"

const PLAYER_ID = "player"

export function buildPlayerFighter(
  cell: { row: number; col: number },
  initiative: number,
  name = "You",
): ExploreCombatPhase["fighters"][number] {
  return {
    id: PLAYER_ID,
    name,
    team: "player",
    cell,
    ac: 14,
    maxHp: 24,
    hp: 24,
    initiative,
    dexMod: 2,
    attackBonus: 5,
    damageExpr: "1d8+3",
  }
}

export function startExploreCombat(
  input: CombatStartInput,
  scene: ExploreScene,
  opts?: { playerName?: string; walkable?: string[] },
): { combat: ExploreCombatPhase; result: CombatActionResult } {
  const encounterId = encounterIdFor(input.sessionId, input.locationId, input.clientTurn)
  const seed = input.seed || encounterId

  const playerCell =
    input.locationId === HARBOR_VAULTS_BOSS_ARENA.locationId
      ? HARBOR_VAULTS_BOSS_ARENA.playerSpawn
      : input.playerCell

  const enemies: ExploreCombatPhase["fighters"] = []
  const bossFromScene = resolveBossForScene(scene)
  const bossId = input.bossId ?? scene.combat?.bossId

  if (bossId) {
    const boss = bossById(bossId) ?? bossFromScene
    if (boss) {
      const bossCell =
        input.locationId === HARBOR_VAULTS_BOSS_ARENA.locationId
          ? HARBOR_VAULTS_BOSS_ARENA.bossSpawn
          : enemySpawnCells(scene).find((s) => s.enemyId.includes("boss"))?.cell ??
            enemySpawnCells(scene)[0]?.cell ?? { row: 8, col: 16 }
      enemies.push(fightersFromBoss(boss, bossCell, 0))
    }
  }

  const enemyIds = input.enemyIds.length ? input.enemyIds : enemySpawnCells(scene).map((s) => s.enemyId)
  for (const id of enemyIds) {
    if (bossId && (id === bossId || id.includes("boss"))) continue
    const tpl = enemyTemplate(id)
    const spawn = enemySpawnCells(scene).find((s) => s.enemyId === id)
    if (!tpl || !spawn) continue
    enemies.push(fightersFromTemplate(tpl, spawn.cell, 0, `${id}-${spawn.cell.row}-${spawn.cell.col}`))
  }

  let fighters = [
    buildPlayerFighter(playerCell, 0, opts?.playerName ?? "You"),
    ...enemies.map((e) => ({ ...e, initiative: 0 })),
  ]
  fighters = rollFighterInitiatives(seed, fighters)
  const order = sortInitiativeOrder(fighters)

  const economy = freshTurnEconomy(input.characterClass)
  const bossDef = bossId ? bossById(bossId) ?? bossFromScene ?? undefined : undefined

  const combat: ExploreCombatPhase = {
    encounterId,
    locationId: input.locationId,
    round: 1,
    turnIndex: 0,
    order,
    fighters,
    bossDef: bossDef ?? undefined,
    clientTurn: input.clientTurn,
    seed,
    initiativeKey: seed,
    status: "active",
    playerSecondWindUsed: false,
    ...economy,
  }

  const applied: EngineEffect[] = [{ type: "start_combat", encounterId }]
  const result: CombatActionResult = {
    actionId: `start-${encounterId}`,
    applied,
    narrationHint: EXPLORE_COMBAT_COPY.start,
    combat,
    ui: { banner: EXPLORE_COMBAT_COPY.start },
  }

  return { combat, result }
}

export function defaultPlayerCellForScene(scene: ExploreScene): { row: number; col: number } {
  const { row, col } = normToWalkCell(scene.spawns.default.x, scene.spawns.default.y)
  return { row, col }
}