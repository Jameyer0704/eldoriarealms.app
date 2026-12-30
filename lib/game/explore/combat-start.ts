import { classCombatProfile } from "@/lib/game/combat-balance"
import { damageExpression } from "@/lib/game/combat"
import { CANONICAL_CLASSES } from "@/lib/game/content/classes"
import { scaleEnemyAc } from "@/lib/game/difficulty"
import { abilityModifier, proficiencyBonus } from "@/lib/game/progression"
import { bossById } from "@/lib/game/bosses"
import { EXPLORE_COMBAT_COPY } from "@/lib/game/explore/combat-copy"
import {
  encounterIdFor,
  enemySpawnCells,
  enemyTemplate,
  fightersFromBoss,
  fightersFromTemplate,
  HARBOR_VAULTS_BOSS_ARENA,
} from "@/lib/game/explore/combat-encounters"
import {
  freshTurnEconomy,
  rollFighterInitiatives,
  sortInitiativeOrder,
} from "@/lib/game/explore/combat-initiative"
import type {
  CombatActionResult,
  CombatHero,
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
  hero?: CombatHero,
): ExploreCombatPhase["fighters"][number] {
  const base = { id: PLAYER_ID, name, team: "player" as const, cell, initiative }
  if (!hero) {
    return { ...base, ac: 14, maxHp: 24, hp: 24, dexMod: 2, attackBonus: 5, damageExpr: "1d8+3" }
  }
  const cls = hero.character_class.trim().toLowerCase()
  const profile = classCombatProfile(cls, hero.level)
  const proficiency = proficiencyBonus(hero.level)
  const dexMod = abilityModifier(hero.dexterity)
  const strMod = abilityModifier(hero.strength)
  const finesse = ["rogue", "ranger", "monk", "bard"].includes(cls)
  const meleeMod = finesse ? Math.max(strMod, dexMod) : strMod
  const casting = CANONICAL_CLASSES[cls].spellcastingAbility
  const spellMod = abilityModifier(
    casting === "Intelligence"
      ? hero.intelligence
      : casting === "Wisdom"
        ? hero.wisdom
        : hero.charisma,
  )
  return {
    ...base,
    name: hero.character_name,
    hp: hero.hit_points,
    maxHp: hero.max_hit_points,
    ac: hero.armor_class,
    dexMod,
    attackBonus: proficiency + meleeMod,
    damageExpr: profile.cantrip
      ? damageExpression(1, 6, meleeMod)
      : damageExpression(profile.diceCount, profile.die, meleeMod),
    attacksPerAction: profile.attacks,
    cantrip: profile.cantrip
      ? {
          attackBonus: proficiency + spellMod,
          damageExpr: damageExpression(
            profile.diceCount,
            profile.die,
            profile.addAbilityDamage ? spellMod : 0,
          ),
        }
      : undefined,
  }
}

export function startExploreCombat(
  input: CombatStartInput,
  scene: ExploreScene,
  opts?: { playerName?: string; walkable?: string[] },
): { combat: ExploreCombatPhase; result: CombatActionResult } {
  if (!scene.combat?.enabled || scene.locationId !== input.locationId)
    throw new Error("No encounter here.")
  const encounterId = input.ownerPlayerId
    ? input.seed
    : encounterIdFor(input.sessionId, input.locationId, input.clientTurn)
  const seed = input.seed || encounterId

  const playerCell =
    input.locationId === HARBOR_VAULTS_BOSS_ARENA.locationId
      ? HARBOR_VAULTS_BOSS_ARENA.playerSpawn
      : input.playerCell

  const enemies: ExploreCombatPhase["fighters"] = []
  const spawns = enemySpawnCells(scene)
  const bossId = input.bossId ?? scene.combat.bossId
  const bossDef = bossId ? bossById(bossId) : undefined

  if (bossDef) {
    const bossCell =
      input.locationId === HARBOR_VAULTS_BOSS_ARENA.locationId
        ? HARBOR_VAULTS_BOSS_ARENA.bossSpawn
        : (spawns.find((s) => s.enemyId === bossId)?.cell ?? spawns[0]?.cell ?? { row: 8, col: 16 })
    enemies.push(fightersFromBoss(bossDef, bossCell, 0))
  }

  for (const { enemyId, cell } of spawns) {
    if (input.enemyIds.length && !input.enemyIds.includes(enemyId)) continue
    const tpl = enemyTemplate(enemyId)
    if (!tpl) continue
    enemies.push(fightersFromTemplate(tpl, cell, 0, `${enemyId}-${cell.row}-${cell.col}`))
  }
  if (!enemies.length) throw new Error("No opponents here.")

  const difficultyMode = input.difficultyMode ?? "standard"
  const characterClass = input.hero?.character_class ?? input.characterClass
  const fighters = rollFighterInitiatives(seed, [
    buildPlayerFighter(playerCell, 0, opts?.playerName, input.hero),
    ...enemies.map((e) => ({ ...e, ac: scaleEnemyAc(difficultyMode, e.ac) })),
  ])
  const order = sortInitiativeOrder(fighters)
  const economy = freshTurnEconomy(characterClass)

  const combat: ExploreCombatPhase = {
    encounterId,
    locationId: input.locationId,
    characterClass,
    difficultyMode,
    ownerPlayerId: input.ownerPlayerId,
    rescuesUsed: input.rescuesUsed ?? 0,
    revision: 0,
    extraAttacksRemaining: 0,
    round: 1,
    turnIndex: 0,
    order,
    fighters,
    bossDef,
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
