/**
 * Test-only solo combat lifecycle audit (Dec 30, 2026).
 * Asserts CURRENT behaviour of existing public functions. Known bugs are
 * documented with it.fails (expected to fail today) or it.todo. Nothing is fixed.
 * Unit level only: in-memory DB double, no real DB, no browser.
 */
import { beforeEach, describe, expect, it, vi } from "vitest"
import { rollAttack } from "@/lib/game/combat"
import { effectiveArmorClass } from "@/lib/game/inventory"
import { shouldLevelUp, xpForNextLevel } from "@/lib/game/progression"
import { slotsForLevel } from "@/lib/game/spell-slots"
import { startExploreCombat } from "@/lib/game/explore/combat-start"
import {
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
} from "@/lib/game/explore/combat-resolve"
import {
  activeFighter,
  sortInitiativeOrder,
} from "@/lib/game/explore/combat-initiative"
import {
  readCombatFromMemory,
  writeCombatToMemory,
} from "@/lib/game/explore/combat-memory"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { combatStartFromAmbush } from "@/lib/game/explore/combat-triggers"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { COMBAT_END_TURN_CHOICE, type ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import type { PlayerAction } from "@/lib/game/explore/schema"
import type { InventoryItem } from "@/lib/types"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"

const SESSION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const PLAYER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const USER_ID = "user-combat-audit"

const fixture = vi.hoisted(() => ({ state: null as MemoryDbState | null }))

vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: async () => ({ userId: USER_ID, role: "owner" }),
}))
vi.mock("@/lib/auth", () => ({
  getUserId: async () => USER_ID,
  requirePlayUser: async () => ({ id: USER_ID }),
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: (...args: unknown[]) => createMemoryDb(fixture.state!).select(...(args as [])),
    update: (...args: unknown[]) => createMemoryDb(fixture.state!).update(...(args as [])),
    insert: (...args: unknown[]) => createMemoryDb(fixture.state!).insert(...(args as [])),
    delete: (...args: unknown[]) => createMemoryDb(fixture.state!).delete(...(args as [])),
    transaction: (run: (tx: unknown) => Promise<unknown>) =>
      createMemoryDb(fixture.state!).transaction(run),
  },
}))

function docksScene() {
  const scene = getExploreSceneByLocationId("loc-harbor-docks")
  if (!scene) throw new Error("missing harbor docks scene")
  return scene
}

function start(seed = "audit-seed", clientTurn = 1) {
  const scene = docksScene()
  return startExploreCombat(
    combatStartFromAmbush({
      sessionId: SESSION_ID,
      scene,
      enemyIds: ["dock-thug"],
      clientTurn,
      seed,
    }),
    scene,
  )
}

let actionSeq = 0
function action(partial: Partial<PlayerAction> & Pick<PlayerAction, "verb">): PlayerAction {
  actionSeq += 1
  return {
    id: `audit-${actionSeq}`,
    sessionId: SESSION_ID,
    source: "combat",
    clientTurn: 1,
    ...partial,
  } as PlayerAction
}

function enemyOf(combat: ExploreCombatPhase) {
  return combat.fighters.find((f) => f.team === "enemy")!
}
function playerOf(combat: ExploreCombatPhase) {
  return combat.fighters.find((f) => f.team === "player")!
}

/** Put the player adjacent to the enemy and on the player's turn. */
function adjacentPlayerTurn(combat: ExploreCombatPhase): ExploreCombatPhase {
  const enemy = enemyOf(combat)
  return {
    ...combat,
    order: ["player", enemy.id],
    turnIndex: 0,
    actionRemaining: 1,
    fighters: combat.fighters.map((f) =>
      f.team === "player" ? { ...f, cell: { row: enemy.cell.row, col: enemy.cell.col - 1 } } : f,
    ),
  }
}

function attack(combat: ExploreCombatPhase, targetId = enemyOf(combat).id) {
  return resolveExploreCombatAction(
    {
      action: action({ verb: "attack", target: { kind: "enemy", id: targetId } }),
      combat,
      contentMode: "standard",
    },
    docksScene().walkable,
  )
}

beforeEach(() => {
  fixture.state = {
    session: {
      id: SESSION_ID,
      owner_user_id: USER_ID,
      story_memory: { explore: { pos: {}, shops: {}, takenLoot: [], mode: "explore" } },
    },
    player: {
      id: PLAYER_ID,
      session_id: SESSION_ID,
      user_id: USER_ID,
      character_name: "Audit",
      character_class: "Wizard",
      level: 1,
      experience_points: 0,
      hit_points: 12,
      max_hit_points: 12,
      constitution: 12,
      armor_class: 12,
      spell_slots: { "1": 2 },
      spell_slots_max: { "1": 2 },
      gold: 0,
    },
    items: [],
  }
})

describe("encounter start and initiative", () => {
  it("starts an active encounter with the player and the scene enemy", () => {
    const { combat, result } = start()
    expect(combat.status).toBe("active")
    expect(combat.round).toBe(1)
    expect(combat.fighters.map((f) => f.team).sort()).toEqual(["enemy", "player"])
    expect(enemyOf(combat).enemyTemplateId ?? enemyOf(combat).id).toContain("dock-thug")
    expect(result.applied).toContainEqual({ type: "start_combat", encounterId: combat.encounterId })
  })

  it("orders turns by initiative descending and is deterministic for a seed", () => {
    const a = start("seed-x").combat
    const b = start("seed-x").combat
    expect(a.order).toEqual(b.order)
    expect(a.order).toEqual(sortInitiativeOrder(a.fighters))
    const inits = a.order.map((id) => a.fighters.find((f) => f.id === id)!.initiative)
    expect([...inits].sort((x, y) => y - x)).toEqual(inits)
  })

  it("records current behaviour: the player fighter uses fixed mock stats, not the saved character", () => {
    const p = playerOf(start().combat)
    // buildPlayerFighter hard-codes ac 14, hp 24, attackBonus 5.
    expect({ ac: p.ac, hp: p.hp, attackBonus: p.attackBonus }).toEqual({ ac: 14, hp: 24, attackBonus: 5 })
  })

  it("an unknown enemy id starts combat with no enemies (documents current behaviour)", () => {
    const scene = docksScene()
    const { combat } = startExploreCombat(
      combatStartFromAmbush({ sessionId: SESSION_ID, scene, enemyIds: ["no-such-enemy"], clientTurn: 1, seed: "s" }),
      scene,
    )
    expect(combat.fighters.filter((f) => f.team === "enemy")).toHaveLength(0)
    expect(combat.status).toBe("active")
  })
})

describe("attack, damage, AC and turn economy", () => {
  it("rollAttack: nat 1 misses, nat 20 hits, otherwise total >= AC hits", () => {
    expect(rollAttack(1, 10, 5).hit).toBe(false)
    expect(rollAttack(20, -5, 30).hit).toBe(true)
    expect(rollAttack(10, 3, 13).hit).toBe(true)
    expect(rollAttack(10, 2, 13).hit).toBe(false)
  })

  it("attacking an invalid or unknown target is refused", () => {
    const combat = adjacentPlayerTurn(start().combat)
    const res = attack(combat, "ghost-target")
    expect(res.refused?.reason).toBe("No valid target.")
    expect(res.combat).toBeNull()
  })

  it("attacking a dead enemy is refused", () => {
    const base = adjacentPlayerTurn(start().combat)
    const combat = { ...base, fighters: base.fighters.map((f) => (f.team === "enemy" ? { ...f, hp: 0 } : f)) }
    expect(attack(combat).refused?.reason).toBe("No valid target.")
  })

  it("a second attack in the same turn is refused (double action)", () => {
    const combat = adjacentPlayerTurn(start().combat)
    const first = attack(combat)
    expect(first.refused).toBeUndefined()
    const next = first.combat!
    if (next.status !== "active") return
    const second = attack(next)
    expect(second.refused?.reason).toBe("You already acted.")
  })

  it("a player combat action on the enemy's turn is refused", () => {
    const base = adjacentPlayerTurn(start().combat)
    const enemyTurn = { ...base, turnIndex: 1 }
    expect(activeFighter(enemyTurn)?.team).toBe("enemy")
    expect(attack(enemyTurn).refused?.reason).toBe("Wait for your turn.")
  })

  it("end turn advances to the next combatant", () => {
    const combat = adjacentPlayerTurn(start().combat)
    const res = resolveExploreCombatAction(
      { action: action({ verb: "wait", choiceId: COMBAT_END_TURN_CHOICE }), combat, contentMode: "standard" },
      docksScene().walkable,
    )
    expect(res.combat?.turnIndex).toBe(1)
  })

  it("actions after combat ended are refused", () => {
    const combat = { ...adjacentPlayerTurn(start().combat), status: "victory" as const }
    expect(attack(combat).refused?.reason).toBe("Combat is over.")
  })
})

describe("victory, defeat and XP handoff", () => {
  it("reducing the last enemy to 0 HP ends combat in victory", () => {
    let combat = adjacentPlayerTurn(start().combat)
    combat = { ...combat, fighters: combat.fighters.map((f) => (f.team === "enemy" ? { ...f, hp: 1, ac: 1 } : f)) }
    let victory = false
    for (let i = 0; i < 40 && !victory; i++) {
      const res = attack({ ...combat, actionRemaining: 1 })
      if (res.combat?.status === "victory") {
        victory = true
        expect(res.applied).toContainEqual({ type: "end_combat", victory: true })
      }
    }
    expect(victory).toBe(true)
  })

  it("victory in explore combat awards no XP by itself (no XP effect emitted)", () => {
    let combat = adjacentPlayerTurn(start().combat)
    combat = { ...combat, fighters: combat.fighters.map((f) => (f.team === "enemy" ? { ...f, hp: 1, ac: 1 } : f)) }
    for (let i = 0; i < 40; i++) {
      const res = attack({ ...combat, actionRemaining: 1 })
      if (res.combat?.status === "victory") {
        expect(res.applied.every((e) => e.type !== ("xp" as string))).toBe(true)
        return
      }
    }
    throw new Error("no victory reached")
  })

  it("player at 0 HP from an enemy turn ends combat as fled (defeat recovery), not death", () => {
    let sawEnd = false
    for (let seed = 0; seed < 60 && !sawEnd; seed++) {
      const base = adjacentPlayerTurn(start(`defeat-${seed}`).combat)
      const enemyTurn: ExploreCombatPhase = {
        ...base,
        turnIndex: 1,
        fighters: base.fighters.map((f) =>
          f.team === "player"
            ? { ...f, hp: 1, ac: 1 }
            : { ...f, cell: { row: playerOf(base).cell.row, col: playerOf(base).cell.col + 1 } },
        ),
      }
      const res = resolveExploreCombatEnemyTurn(enemyTurn, docksScene().walkable)
      if (res.combat?.status === "fled") {
        sawEnd = true
        expect(res.applied).toContainEqual({ type: "end_combat", victory: false })
        expect(playerOf(res.combat).hp).toBeGreaterThan(0)
      }
    }
    expect(sawEnd).toBe(true)
  })

  it("level thresholds: shouldLevelUp uses cumulative XP", () => {
    expect(xpForNextLevel(1)).toBeGreaterThan(0)
    expect(shouldLevelUp(1, xpForNextLevel(1))).toBe(true)
    expect(shouldLevelUp(1, xpForNextLevel(1) - 1)).toBe(false)
  })
})

describe("spell use in combat", () => {
  it("explore combat refuses cast actions (no spell path in solo explore combat)", () => {
    const combat = adjacentPlayerTurn(start().combat)
    const res = resolveExploreCombatAction(
      { action: action({ verb: "cast" }), combat, contentMode: "standard" },
      docksScene().walkable,
    )
    expect(res.refused?.reason).toBeTruthy()
  })

  it("level-1 wizard slot table has two 1st-level slots", () => {
    expect(slotsForLevel("Wizard", 1)).toEqual({ "1": 2 })
  })
})

describe("save mid-combat and reload/resume", () => {
  it("writeCombatToMemory then readCombatFromMemory restores round, turn, HP and order", () => {
    const combat = { ...adjacentPlayerTurn(start().combat), round: 3 }
    const memory: Record<string, unknown> = { explore: { pos: {}, shops: {}, takenLoot: [], mode: "explore" } }
    writeCombatToMemory(memory, combat)
    const restored = readCombatFromMemory(JSON.parse(JSON.stringify(memory)))
    expect(restored).not.toBeNull()
    expect(restored!.round).toBe(3)
    expect(restored!.order).toEqual(combat.order)
    expect(restored!.fighters.map((f) => f.hp)).toEqual(combat.fighters.map((f) => f.hp))
    expect(restored!.turnIndex).toBe(combat.turnIndex)
  })

  it("a finished combat is cleared from memory on save", () => {
    const combat = { ...start().combat, status: "victory" as const }
    const memory: Record<string, unknown> = {}
    writeCombatToMemory(memory, combat)
    expect(readCombatFromMemory(memory)).toBeNull()
  })

  it("patchExploreCombat saves an active combat and it reloads", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    const combat = { ...adjacentPlayerTurn(start().combat), round: 2 }
    await patchExploreCombat(SESSION_ID, combat)
    const restored = readCombatFromMemory(fixture.state!.session.story_memory)
    expect(restored?.round).toBe(2)
    expect(restored?.encounterId).toBe(combat.encounterId)
  })

  it.fails("KNOWN BUG: patchExploreState (explore merge) should keep a saved mid-combat block", async () => {
    const { patchExploreCombat, patchExploreState } = await import("@/app/actions/explore-state-actions")
    await patchExploreCombat(SESSION_ID, adjacentPlayerTurn(start().combat))
    expect(readCombatFromMemory(fixture.state!.session.story_memory)).not.toBeNull()
    await patchExploreState(SESSION_ID, { takenLoot: ["harbor-crate"] })
    // mergeExploreIntoStoryMemory rebuilds explore without the combat key.
    expect(readCombatFromMemory(fixture.state!.session.story_memory)).not.toBeNull()
  })

  it.fails("KNOWN BUG: merge helper should keep explore.combat (unit view of the same path)", () => {
    const memory: Record<string, unknown> = {}
    writeCombatToMemory(memory, start().combat)
    const merged = mergeExploreIntoStoryMemory(memory, { mode: "explore" })
    expect((merged.explore as Record<string, unknown>).combat).toBeDefined()
  })
})

describe("client-encounter path and missing session", () => {
  it("DOCUMENTS BUG: a client-authored encounter is persisted by patchExploreCombat without server registration", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    await patchExploreCombat(SESSION_ID, start("client-only", 3).combat)
    // Existing client-encounter-guard tests expect a rejection; record what happens.
    expect(readCombatFromMemory(fixture.state!.session.story_memory)?.seed).toBe("client-only")
  })

  it("DOCUMENTS: missing session resolves without error in the in-memory DB double", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    await expect(patchExploreCombat("cccccccc-cccc-4ccc-8ccc-cccccccccccc", start().combat)).resolves.toBeUndefined()
  })
  it.todo("missing session against a real/filtered DB returns SESSION_NOT_FOUND")
})

describe("AC on equip/drop", () => {
  const mail = (equipped: boolean) =>
    ({ id: "i1", is_equipped: equipped, armor_bonus: 3, item_type: "armor" }) as unknown as InventoryItem

  it("effectiveArmorClass adds equipped armor only", () => {
    expect(effectiveArmorClass(12, [mail(true)])).toBe(15)
    expect(effectiveArmorClass(12, [mail(false)])).toBe(12)
  })

  it("explore combat player AC does not read equipment (fixed mock AC 14)", () => {
    expect(playerOf(start().combat).ac).toBe(14)
  })

  it.todo("stale AC on equip/drop: stored players.armor_class after setItemEquipped (needs DB-backed action harness)")
})

describe("known Codex level-up findings F1-F5", () => {
  it("F2: shouldLevelUp(1, 2200) is true, so level 1 at 2,200 XP is eligible; no auto level-up on load", () => {
    expect(shouldLevelUp(1, 2200)).toBe(true)
  })

  it.todo("F1: ability-score milestones leave scores and pending points unchanged")
  it.todo("F2 (reload path): level-1 wizard with 2,200 XP stays level 1 after reload until checkAndLevelUp")
  it.todo("F3: four saved starter spells give no Grimoire cards; panel shows mock slots")
  it.todo("F4: dismissed level-up cards reappear after reload; typed events render blank rows")
  it.todo("F5: four class unlocks disagree between canonical definitions and AI summaries")
  it.todo("spell-slot pass-through (definition not recorded in local notes)")
  it.todo("raw XP write in game-engine-actions.ts (~line 1828) bypasses a dedup'd XP ledger")
})
