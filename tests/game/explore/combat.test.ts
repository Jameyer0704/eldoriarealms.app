import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import { phaseFromHp, detectPhaseTransition, BOSS_HARBOR_BAILIFF_VANE } from "@/lib/game/bosses"
import {
  attackHitChancePercent,
  formatAttackHitChanceLine,
  resolveAttackModifier,
} from "@/lib/game/explore/combat-hit"
import { isWithinMovement, feetToCombatCells } from "@/lib/game/explore/combat-grid"
import { getDefaultRoundActions } from "@/lib/game/combat"
import {
  enemySpawnCells,
  HARBOR_VAULTS_BOSS_ARENA,
  MOCK_EXPLORE_ENEMIES,
} from "@/lib/game/explore/combat-encounters"
import {
  parseExploreCombatState,
  serializeExploreCombatState,
  readCombatFromMemory,
  writeCombatToMemory,
} from "@/lib/game/explore/combat-memory"
import { sortInitiativeOrder, rollFighterInitiatives } from "@/lib/game/explore/combat-initiative"
import {
  defaultPlayerCellForScene,
  startExploreCombat,
} from "@/lib/game/explore/combat-start"
import {
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
} from "@/lib/game/explore/combat-resolve"
import { violenceLineForBossPhase, violenceAllowedGraphic } from "@/lib/game/explore/combat-violence"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import type { PlayerAction } from "@/lib/game/explore/schema"
import { COMBAT_END_TURN_CHOICE } from "@/lib/game/explore/combat-types"

const WALKABLE = getExploreSceneByLocationId("loc-harbor-docks")!.walkable

function playerAction(partial: Partial<PlayerAction> & Pick<PlayerAction, "verb">): PlayerAction {
  return {
    id: "act-test",
    sessionId: "sess-1",
    source: "combat",
    clientTurn: 3,
    ...partial,
  }
}

describe("explore combat hit chance", () => {
  it("matches 55% at AC 14 with +4 modifier", () => {
    expect(attackHitChancePercent(4, 14)).toBe(55)
    expect(formatAttackHitChanceLine("Guard", 4, 14)).toBe(
      "Guard · d20+4 vs AC 14 · Needs 10 or higher · 55% chance",
    )
  })

  it("caps gear bonuses at +4 total before ability mod", () => {
    const mod = resolveAttackModifier({
      proficiencyAndAbility: 2,
      gear: 3,
      magicItemBuff: 3,
    })
    expect(mod).toBe(6)
  })
})

describe("explore combat movement", () => {
  it("refuses 7 cells when speed is 30 ft (6 cells)", () => {
    const from = { row: 10, col: 10 }
    const to = { row: 10, col: 17 }
    const speedCells = feetToCombatCells(getDefaultRoundActions().movement)
    expect(speedCells).toBe(6)
    expect(isWithinMovement(WALKABLE, from, to, speedCells)).toBe(false)
  })
})

describe("explore combat initiative persistence", () => {
  it("keeps stable order across serialize round-trip", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    const { combat } = startExploreCombat(
      {
        sessionId: "sess-9",
        locationId: scene.locationId,
        source: "spawn",
        enemyIds: ["dock-thug"],
        playerCell: defaultPlayerCellForScene(scene),
        seed: "seed-init",
        clientTurn: 2,
      },
      scene,
    )
    const raw = serializeExploreCombatState(combat)
    const parsed = parseExploreCombatState(raw)
    expect(parsed?.order).toEqual(combat.order)
    expect(parsed?.fighters.map((f) => f.initiative)).toEqual(combat.fighters.map((f) => f.initiative))

    const memory: Record<string, unknown> = {}
    writeCombatToMemory(memory, combat!)
    expect(readCombatFromMemory(memory)?.initiativeKey).toBe("seed-init")
  })

  it("sorts ties by fighter id", () => {
    const fighters = rollFighterInitiatives("tie-seed", [
      {
        id: "b",
        name: "B",
        team: "enemy",
        cell: { row: 1, col: 1 },
        ac: 12,
        maxHp: 10,
        hp: 10,
        initiative: 0,
        dexMod: 0,
        attackBonus: 3,
        damageExpr: "1d4",
      },
      {
        id: "a",
        name: "A",
        team: "enemy",
        cell: { row: 2, col: 2 },
        ac: 12,
        maxHp: 10,
        hp: 10,
        initiative: 0,
        dexMod: 0,
        attackBonus: 3,
        damageExpr: "1d4",
      },
    ])
    fighters[0]!.initiative = 10
    fighters[1]!.initiative = 10
    expect(sortInitiativeOrder(fighters)).toEqual(["a", "b"])
  })
})

describe("explore combat resolution", () => {
  it("starts harbor dock thug fight from scene spawns", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    expect(enemySpawnCells(scene).some((s) => s.enemyId === "dock-thug")).toBe(true)
    const { combat, result } = startExploreCombat(
      {
        sessionId: "sess-1",
        locationId: scene.locationId,
        source: "hotspot",
        enemyIds: ["dock-thug"],
        playerCell: defaultPlayerCellForScene(scene),
        seed: "dock-fight",
        clientTurn: 1,
      },
      scene,
    )
    expect(result.applied.some((e) => e.type === "start_combat")).toBe(true)
    expect(combat.fighters.length).toBeGreaterThanOrEqual(2)
    expect(MOCK_EXPLORE_ENEMIES["dock-thug"]).toBeTruthy()
  })

  it("runs boss arena for Harbor Vaults / Vane", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    const bossScene = {
      ...scene,
      locationId: HARBOR_VAULTS_BOSS_ARENA.locationId,
      combat: { enabled: true, bossId: BOSS_HARBOR_BAILIFF_VANE.id },
    }
    const { combat } = startExploreCombat(
      {
        sessionId: "sess-boss",
        locationId: HARBOR_VAULTS_BOSS_ARENA.locationId,
        source: "story",
        enemyIds: [BOSS_HARBOR_BAILIFF_VANE.id],
        bossId: BOSS_HARBOR_BAILIFF_VANE.id,
        playerCell: HARBOR_VAULTS_BOSS_ARENA.playerSpawn,
        seed: "vane-arena",
        clientTurn: 5,
      },
      bossScene,
    )
    expect(combat.bossDef?.id).toBe(BOSS_HARBOR_BAILIFF_VANE.id)
    const boss = combat.fighters.find((f) => f.bossId)
    expect(boss?.cell).toEqual(HARBOR_VAULTS_BOSS_ARENA.bossSpawn)
  })

  it("advances phase at boss thresholds", () => {
    expect(phaseFromHp(24, 48, 2)).toBe(2)
    const t = detectPhaseTransition(25, 24, 48, 2)
    expect(t?.toPhase).toBe(2)
  })

  it("resolves player attack as engine-owned PlayerAction", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    const { combat: start } = startExploreCombat(
      {
        sessionId: "sess-atk",
        locationId: scene.locationId,
        source: "spawn",
        enemyIds: ["dock-thug"],
        playerCell: { row: 12, col: 12 },
        seed: "atk-seed",
        clientTurn: 1,
      },
      scene,
    )
    let combat = start
    while (activeEnemyTurn(combat)) {
      const er = resolveExploreCombatEnemyTurn(combat, WALKABLE)
      combat = er.combat!
    }
    const enemy = combat.fighters.find((f) => f.team === "enemy" && f.hp > 0)!
    combat = { ...combat, fighters: combat.fighters.map((f) => (f.team === "player" ? { ...f, cell: { row: enemy.cell.row, col: enemy.cell.col + 1 } } : f)) }

    const res = resolveExploreCombatAction(
      {
        action: playerAction({
          verb: "attack",
          target: { kind: "enemy", id: enemy.id },
        }),
        combat,
        contentMode: "standard",
        gearDiceBonus: 0,
      },
      WALKABLE,
    )
    expect(res.roll).toBeTruthy()
    expect(res.refused).toBeUndefined()
  })

  it("PG-13 hides graphic boss violence", () => {
    const mature = violenceLineForBossPhase(BOSS_HARBOR_BAILIFF_VANE, 1, "mature")
    const pg = violenceLineForBossPhase(BOSS_HARBOR_BAILIFF_VANE, 1, "standard")
    expect(violenceAllowedGraphic("standard")).toBe(false)
    expect(mature).toMatch(/chain-hook|collarbone/i)
    expect(pg).not.toMatch(/gouges|tears/i)
  })

  it("end turn advances banner", () => {
    const scene = getExploreSceneByLocationId("loc-harbor-docks")!
    const { combat: start } = startExploreCombat(
      {
        sessionId: "sess-end",
        locationId: scene.locationId,
        source: "spawn",
        enemyIds: ["dock-thug"],
        playerCell: defaultPlayerCellForScene(scene),
        seed: "end-turn-player",
        clientTurn: 1,
      },
      scene,
    )
    let combat = start!
    for (let i = 0; i < 8 && activeEnemyTurn(combat); i++) {
      const ai = resolveExploreCombatEnemyTurn(combat, WALKABLE)
      combat = ai.combat!
    }
    const res = resolveExploreCombatAction(
      {
        action: playerAction({ verb: "wait", choiceId: COMBAT_END_TURN_CHOICE }),
        combat,
        contentMode: "standard",
      },
      WALKABLE,
    )
    expect(res.ui?.banner).toBeTruthy()
  })
})

function activeEnemyTurn(combat: NonNullable<ReturnType<typeof startExploreCombat>["combat"]>) {
  const id = combat.order[combat.turnIndex]
  const f = combat.fighters.find((x) => x.id === id)
  return f?.team === "enemy"
}

describe("explore combat markup", () => {
  it("exposes overlay, dock, and 44px targets", () => {
    const css = fs.readFileSync(
      path.join(process.cwd(), "components/explore/combat/combat.module.css"),
      "utf8",
    )
    expect(css).toMatch(/min-height:\s*44px/)
    expect(css).toMatch(/min-width:\s*44px/)
    expect(css).toMatch(/prefers-reduced-motion/)
    const overlay = fs.readFileSync(
      path.join(process.cwd(), "components/explore/combat/explore-combat-overlay.tsx"),
      "utf8",
    )
    expect(overlay).toMatch(/ExploreCombatOverlay/)
    expect(overlay).toMatch(/BossEncounterCard|ExploreBossArena/)
  })
})