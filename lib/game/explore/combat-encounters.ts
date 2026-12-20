import { BOSS_HARBOR_BAILIFF_VANE, bossById, type BossDef } from "@/lib/game/bosses"
import type { GridCell } from "@/lib/game/explore/path"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { normToWalkCell } from "@/lib/game/explore/walk-grid"
import type { ExploreCombatFighter } from "@/lib/game/explore/combat-types"

export type MockEnemyTemplate = {
  id: string
  name: string
  ac: number
  maxHp: number
  dexMod: number
  attackBonus: number
  damageExpr: string
  canTalk?: boolean
}

/** Mocks only — no live content imports. */
export const MOCK_EXPLORE_ENEMIES: Record<string, MockEnemyTemplate> = {
  "dock-thug": {
    id: "dock-thug",
    name: "Dock thug",
    ac: 12,
    maxHp: 14,
    dexMod: 1,
    attackBonus: 4,
    damageExpr: "1d6+2",
    canTalk: true,
  },
  "harbor-enforcer": {
    id: "harbor-enforcer",
    name: "Harbor enforcer",
    ac: 13,
    maxHp: 18,
    dexMod: 0,
    attackBonus: 5,
    damageExpr: "1d8+2",
    canTalk: false,
  },
}

export const HARBOR_VAULTS_BOSS_ARENA = {
  locationId: "loc-harbor-vaults",
  bossId: BOSS_HARBOR_BAILIFF_VANE.id,
  playerSpawn: { row: 12, col: 8 } satisfies GridCell,
  bossSpawn: { row: 8, col: 20 } satisfies GridCell,
}

export function enemyTemplate(id: string): MockEnemyTemplate | null {
  return MOCK_EXPLORE_ENEMIES[id] ?? null
}

export function fightersFromBoss(
  boss: BossDef,
  bossCell: GridCell,
  initiative: number,
): ExploreCombatFighter {
  return {
    id: boss.id,
    name: boss.name,
    team: "enemy",
    cell: bossCell,
    ac: boss.ac,
    maxHp: boss.hpMax,
    hp: boss.hpMax,
    initiative,
    dexMod: 1,
    attackBonus: 5,
    damageExpr: "1d8+3",
    bossId: boss.id,
    enemyTemplateId: boss.id,
    canTalk: false,
  }
}

export function fightersFromTemplate(
  tpl: MockEnemyTemplate,
  cell: GridCell,
  initiative: number,
  instanceId?: string,
): ExploreCombatFighter {
  return {
    id: instanceId ?? tpl.id,
    name: tpl.name,
    team: "enemy",
    cell,
    ac: tpl.ac,
    maxHp: tpl.maxHp,
    hp: tpl.maxHp,
    initiative,
    dexMod: tpl.dexMod,
    attackBonus: tpl.attackBonus,
    damageExpr: tpl.damageExpr,
    enemyTemplateId: tpl.id,
    canTalk: tpl.canTalk,
  }
}

export function resolveBossForScene(scene: ExploreScene): BossDef | null {
  const bossId = scene.combat?.bossId
  if (!bossId) return null
  return bossById(bossId) ?? null
}

export function enemySpawnCells(scene: ExploreScene): Array<{ enemyId: string; cell: GridCell }> {
  const out: Array<{ enemyId: string; cell: GridCell }> = []
  for (const spawn of scene.combat?.enemySpawns ?? []) {
    const { row, col } = normToWalkCell(spawn.at.x, spawn.at.y)
    out.push({ enemyId: spawn.enemyId, cell: { row, col } })
  }
  return out
}

export function encounterIdFor(sessionId: string, locationId: string, clientTurn: number): string {
  return `enc:${sessionId}:${locationId}:${clientTurn}`
}