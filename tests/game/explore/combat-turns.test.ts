import { describe, expect, it } from "vitest"
import { BOSS_HARBOR_BAILIFF_VANE } from "@/lib/game/bosses"
import {
  advanceTurn,
  activeFighter,
  attackHitChancePercent,
  COMBAT_DASH_CHOICE,
  COMBAT_END_TURN_CHOICE,
  defaultPlayerCellForScene,
  formatAttackHitChanceLine,
  parseExploreCombatState,
  playerFighter,
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
  serializeExploreCombatState,
  startExploreCombat,
  type ExploreCombatPhase,
} from "@/lib/game/explore/combat-index"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import type { PlayerAction } from "@/lib/game/explore/schema"

const field = Array<string>(18).fill(".".repeat(32))
const docks = getExploreSceneByLocationId("loc-harbor-docks")!
const hero = {
  character_name: "Eve",
  character_class: "Wizard",
  level: 5,
  armor_class: 12,
  max_hit_points: 28,
  hit_points: 21,
  dexterity: 14,
  strength: 8,
  intelligence: 16,
  wisdom: 10,
  charisma: 10,
}

function start(locationId = docks.locationId, character = hero) {
  const scene = getExploreSceneByLocationId(locationId)!
  return startExploreCombat(
    {
      sessionId: "s",
      locationId,
      seed: "fixed",
      source: "spawn",
      clientTurn: 1,
      playerCell: defaultPlayerCellForScene(scene),
      enemyIds: [],
      hero: character,
      difficultyMode: "hard",
    },
    scene,
  ).combat
}

function duel(enemyCol = 2): ExploreCombatPhase {
  const combat = start()
  const [player, foe] = combat.fighters
  return {
    ...combat,
    order: [player.id, foe.id],
    turnIndex: 0,
    fighters: [
      { ...player, cell: { row: 1, col: 1 }, hp: 100, maxHp: 100, ac: 1 },
      { ...foe, cell: { row: 1, col: enemyCol }, hp: 100, maxHp: 100, attackBonus: 20 },
    ],
  }
}

function act(combat: ExploreCombatPhase, action: Partial<PlayerAction>, grid = field) {
  return resolveExploreCombatAction(
    {
      combat,
      contentMode: "standard",
      action: {
        id: "action",
        source: "combat",
        sessionId: "s",
        clientTurn: 1,
        verb: "attack",
        target: { kind: "enemy", id: combat.fighters[1].id },
        ...action,
      },
    },
    grid,
  )
}

describe("Explore turn rules", () => {
  it("uses the saved character and difficulty for the actual fight and preview", () => {
    const combat = start()
    expect(playerFighter(combat)).toMatchObject({
      name: "Eve",
      hp: 21,
      maxHp: 28,
      ac: 12,
      cantrip: { attackBonus: 6, damageExpr: "2d12+3" },
    })
    expect(combat.fighters[1].ac).toBe(14)
    expect(formatAttackHitChanceLine("Guard", 25, 10)).toContain("Needs 2 ")
    expect(formatAttackHitChanceLine("Guard", -5, 20)).toContain("Needs 20 ")
    expect(attackHitChancePercent(25, 10)).toBe(95)
    expect(attackHitChancePercent(-5, 20)).toBe(5)
  })

  it("spends the main action on a cantrip and cannot change rolls by changing request ids", () => {
    const combat = duel(5)
    const cast = act(combat, { verb: "cast" })
    expect(cast.roll?.modifier).toBe(6)
    expect(cast.combat?.actionRemaining).toBe(0)
    expect(act(combat, { id: "retry", verb: "cast" }).roll).toEqual(cast.roll)
    expect(act(cast.combat!, { verb: "cast" }).refused).toBeDefined()
    expect(act(duel(9), { verb: "cast" }).refused).toBeDefined()
  })

  it("grants Extra Attack only after a martial attack, then expires it", () => {
    const combat = start(docks.locationId, { ...hero, character_class: "Fighter" })
    const [player, enemy] = combat.fighters
    combat.order = [player.id, enemy.id]
    enemy.hp = enemy.maxHp = 100
    player.cell = { row: enemy.cell.row + 1, col: enemy.cell.col }
    expect(act(combat, { verb: "cast" }).refused).toBeDefined()
    const first = act(combat, {}).combat!
    expect(first.extraAttacksRemaining).toBe(1)
    const second = act(first, {}).combat!
    expect(second.extraAttacksRemaining).toBe(0)
    expect(act(second, {}).refused).toBeDefined()
    expect(advanceTurn(first).extraAttacksRemaining).toBe(0)
  })

  it("charges the walkable route and adds a full move for Dash only when available", () => {
    const grid = [...field]
    grid[1] = "..#" + ".".repeat(29)
    const combat = duel(15)
    const move = { verb: "move", target: { kind: "cell", id: "1,3" } } as const
    const moved = act(combat, move, grid).combat!
    expect(moved.movementRemaining).toBe(2)
    const dash = {
      ...move,
      target: { kind: "cell", id: "1,10" },
      choiceId: COMBAT_DASH_CHOICE,
    } as const
    const dashed = act(moved, dash, grid).combat!
    expect(dashed.movementRemaining).toBe(1)
    expect(dashed.actionRemaining).toBe(0)
    expect(
      act(dashed, { ...dash, target: { kind: "cell", id: "1,11" } }, grid).refused,
    ).toBeDefined()
  })

  it("advances toward the hero without swinging from across the map or through a wall", () => {
    const far = advanceTurn(duel(14))
    const next = resolveExploreCombatEnemyTurn(far, field).combat!
    expect(next.fighters[1].cell.col).toBe(8)
    expect(playerFighter(next)?.hp).toBe(100)
    expect(activeFighter(next)?.team).toBe("player")
    const barrier = field.map(() => "..#" + ".".repeat(29))
    const blocked = advanceTurn(duel(3))
    expect(resolveExploreCombatEnemyTurn(blocked, barrier).combat?.fighters).toEqual(
      blocked.fighters,
    )
    expect(act(duel(3), { verb: "cast" }, barrier).refused).toBeDefined()
  })

  it("skips downed enemies through the round boundary and keeps class actions on return", () => {
    const combat = duel()
    combat.fighters.push({ ...combat.fighters[1], id: "fallen", hp: 0 })
    combat.order = ["fallen", "player", combat.fighters[1].id]
    combat.turnIndex = 2
    const next = advanceTurn(combat, "rogue")
    expect(next.round).toBe(2)
    expect(activeFighter(next)?.id).toBe("player")
    expect(next.bonusActionRemaining).toBe(1)
    combat.turnIndex = 0
    const skip = resolveExploreCombatEnemyTurn(combat, field)
    expect(skip.combat?.fighters).toEqual(combat.fighters)
    expect(activeFighter(skip.combat!)?.id).toBe("player")
  })

  it("rolls fresh damage each round, scales it once, and stops at the end of combat", () => {
    const enemy = advanceTurn(duel())
    const hits = new Set<number>()
    for (let round = 1; round <= 30; round++) {
      const damage = (mode: "story" | "standard" | "hard") => {
        const result = resolveExploreCombatEnemyTurn({ ...enemy, round }, field, mode)
        return 100 - playerFighter(result.combat!)!.hp
      }
      const raw = damage("standard")
      if (!raw) continue
      hits.add(raw)
      expect(damage("hard")).toBe(Math.floor(raw * 1.25))
      expect(damage("story")).toBe(Math.max(1, Math.floor(raw / 2)))
    }
    expect(hits.size).toBeGreaterThan(2)
    const finished = { ...enemy, status: "victory" } as const
    expect(resolveExploreCombatEnemyTurn(finished, field).combat).toEqual(finished)
  })

  it("will not spend another turn or make an attack on behalf of a fallen hero", () => {
    const combat = duel()
    combat.fighters[0].hp = 0
    expect(act(combat, {}).refused).toBeDefined()
    expect(act(combat, { verb: "wait", choiceId: COMBAT_END_TURN_CHOICE }).refused).toBeDefined()
  })
})

describe("authored encounters and saves", () => {
  it.each(["loc-privy-vault", "loc-sunken-dais", "loc-harbor-vaults"])(
    "loads the boss at %s across reloads",
    (location) => {
      const combat = start(location)
      expect(combat.bossDef).toBeDefined()
      const raw = serializeExploreCombatState(combat)
      const restored = parseExploreCombatState(raw)!
      expect(restored.bossDef?.id).toBe(combat.bossDef?.id)
      expect(restored.fighters).toEqual(combat.fighters)
      const merged = mergeExploreIntoStoryMemory(
        { explore: { combat: raw } },
        { takenLoot: ["chest"] },
      )
      expect(merged.explore).toMatchObject({ combat: raw, takenLoot: ["chest"] })
    },
  )

  it("applies a boss weakness on the current phase only", () => {
    const combat = start("loc-harbor-vaults")
    const [player, boss] = combat.fighters
    expect(boss.bossId).toBe(BOSS_HARBOR_BAILIFF_VANE.id)
    player.cell = { row: boss.cell.row, col: boss.cell.col - 1 }
    combat.order = [player.id, boss.id]
    const normal = act(combat, { choiceId: "boss_stance_risk" })
    const counter = act(combat, { choiceId: "boss_stance_wit" })
    expect(counter.roll?.modifier).toBe(normal.roll!.modifier + 2)
  })
})

it("doubles the damage dice on a natural 20 without doubling the flat modifier", () => {
  const combat = duel()
  const [player, enemy] = combat.fighters
  player.damageExpr = "1d1+3"
  enemy.ac = 1
  const rolls = Array.from({ length: 150 }, (_, i) => act({ ...combat, round: i + 1 }, {}).roll!)
  expect(rolls.find((r) => r.d20 === 20)).toMatchObject({ critical: true, damage: 5 })
  expect(rolls.find((r) => r.d20 === 1)).toMatchObject({ success: false, damage: 0 })
  expect(rolls.find((r) => r.d20 === 12)).toMatchObject({ critical: false, damage: 4 })
})

it("rejects incomplete, corrupted or already resolved active saves", () => {
  const combat = duel()
  const [player, enemy] = combat.fighters
  for (const broken of [
    { order: [player.id, player.id] },
    { fighters: [player] },
    { fighters: [player, { ...enemy, hp: 0 }] },
    { fighters: [{ ...player, hp: 0 }, enemy] },
    { fighters: [player, { ...enemy, cell: { row: 0, col: 999 } }] },
    { turnIndex: -1 },
    { revision: "oops" },
    { extraAttacksRemaining: 10 },
  ])
    expect(parseExploreCombatState({ ...combat, ...broken })).toBeNull()
})

it("does not grant extra attacks on Dash and allows a rogue to spend the bonus action first", () => {
  const combat = duel(20)
  combat.bonusActionRemaining = 1
  const dashed = act(combat, { verb: "move", choiceId: COMBAT_DASH_CHOICE }).combat!
  expect(dashed.bonusActionRemaining).toBe(0)
  expect(dashed.actionRemaining).toBe(1)
  expect(dashed.movementRemaining).toBe(0)
  const sprint = act(dashed, { verb: "move", choiceId: COMBAT_DASH_CHOICE }).combat!
  expect(sprint.actionRemaining).toBe(0)
  expect(sprint.extraAttacksRemaining).toBe(0)
  expect(act(sprint, {}).refused).toBeDefined()
})
