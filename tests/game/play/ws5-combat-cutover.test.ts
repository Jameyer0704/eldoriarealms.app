import { beforeEach, describe, expect, it, vi } from "vitest"
import fs from "node:fs"
import { combatIsActive } from "@/lib/game/turn/turn-combat"
import { resolveAuthoritativeCombatTurn } from "@/lib/game/turn/turn-combat"
import { readRegisteredCombat } from "@/lib/game/combat/persist"
import { inventoryWritesFromCombat } from "@/lib/game/play/combat-bridge"
import { sequenceRng } from "@/lib/game/combat/rng"
import { startingArmorClass, abilityModifier } from "@/lib/game/progression"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"
import type { CombatGearItem, CombatPlayerSnapshot } from "@/lib/game/combat/types"
import type { InventoryItem } from "@/lib/types"

const SESSION_ID = "11111111-1111-4111-8111-111111111111"
const PLAYER_ID = "22222222-2222-4222-8222-222222222222"
const USER_ID = "user-ws5-combat"
const ARMOR_ID = "armor-chain-ws5"

const fixture = vi.hoisted(() => ({
  state: null as MemoryDbState | null,
}))

vi.mock("@/lib/auth", () => ({
  getUserId: async () => USER_ID,
  requirePlayUser: async () => ({ id: USER_ID }),
}))
vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: async () => ({ userId: USER_ID, role: "owner" }),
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

const playerSnap: CombatPlayerSnapshot = {
  id: PLAYER_ID,
  name: "Mira",
  characterClass: "fighter",
  level: 1,
  hp: 12,
  maxHp: 12,
  storedAc: 12,
  strength: 16,
  dexterity: 14,
  constitution: 12,
  intelligence: 10,
  wisdom: 10,
  charisma: 10,
  spellSlots: { "1": 1 },
  spellSlotsMax: { "1": 1 },
  gold: 4,
  xp: 0,
}

const bag: CombatGearItem[] = [
  { id: "dagger", name: "Dagger", itemType: "weapon", equipped: true, quantity: 1 },
]

const enemy = {
  id: "dock-thug",
  name: "Dock thug",
  enemyId: "dock-thug",
  ac: 12,
  maxHp: 4,
  dexMod: 1,
  attackBonus: 3,
  damageExpr: "1d6+1",
}

function unarmoredAc() {
  return startingArmorClass({
    dexMod: abilityModifier(14),
    conMod: abilityModifier(12),
    wisMod: abilityModifier(10),
    charClass: "fighter",
  })
}

function armoredAc() {
  return startingArmorClass({
    dexMod: abilityModifier(14),
    conMod: abilityModifier(12),
    wisMod: abilityModifier(10),
    charClass: "fighter",
    equippedArmor: { armorBonus: 16, category: "heavy" },
  })
}

describe("WS-5 combat cutover", () => {
  beforeEach(() => {
    fixture.state = {
      session: {
        id: SESSION_ID,
        owner_user_id: USER_ID,
        status: "playing",
        max_players: 1,
        current_turn_player_id: PLAYER_ID,
        story_memory: { version: 1, npcs: [], explore: { pos: {}, shops: {}, takenLoot: [], mode: "explore" } },
      },
      player: {
        id: PLAYER_ID,
        session_id: SESSION_ID,
        user_id: USER_ID,
        character_name: "Mira",
        character_class: "fighter",
        level: 1,
        hit_points: 12,
        max_hit_points: 12,
        armor_class: unarmoredAc(),
        strength: 16,
        dexterity: 14,
        constitution: 12,
        intelligence: 10,
        wisdom: 10,
        charisma: 10,
        gold: 4,
        experience_points: 0,
        spell_slots: { "1": 1 },
        spell_slots_max: { "1": 1 },
        location: "Harbor Docks",
        conditions: [],
        is_dying: false,
        spells: [],
      },
      items: [
        {
          id: ARMOR_ID,
          player_id: PLAYER_ID,
          item_name: "Chain Mail",
          item_type: "armor",
          description: "",
          quantity: 1,
          damage: null,
          armor_bonus: 16,
          is_equipped: false,
          value_gp: 75,
          weight_lb: 55,
          slot: "armor",
          rarity: "common",
          damage_type: null,
          properties: { armorCategory: "heavy" },
          created_at: new Date(),
        },
      ],
    }
  })

  it("treats readRegisteredCombat as combat-active", () => {
    const started = resolveAuthoritativeCombatTurn({
      memory: {},
      player: playerSnap,
      inventory: bag,
      spells: [],
      command: { type: "start", enemy, ownerPlayerId: PLAYER_ID, seed: "active" },
      rng: sequenceRng([18, 4]),
    })
    expect(readRegisteredCombat(started.memory)?.registered).toBe(true)
    expect(combatIsActive(started.memory)).toBe(true)
    expect(combatIsActive({})).toBe(false)
  })

  it("routes combat start and act through applyAuthoritativeCombat", () => {
    const started = resolveAuthoritativeCombatTurn({
      memory: {},
      player: playerSnap,
      inventory: bag,
      spells: [],
      command: { type: "start", enemy, ownerPlayerId: PLAYER_ID, seed: "route" },
      rng: sequenceRng([19, 3]),
    })
    expect(started.encounter.registered).toBe(true)
    const refused = resolveAuthoritativeCombatTurn({
      memory: {},
      player: playerSnap,
      inventory: bag,
      spells: [],
      command: { type: "act", action: { kind: "attack", targetId: "dock-thug" } },
      rng: sequenceRng([12, 4]),
    })
    expect(refused.refused).toMatch(/REGISTER|ENCOUNTER/)
    const engine = fs.readFileSync("app/actions/registered-combat-actions.ts", "utf8")
    expect(engine).toMatch(/resolveAuthoritativeCombatTurn/)
    expect(fs.readFileSync("lib/game/turn/turn-combat.ts", "utf8")).toMatch(/applyAuthoritativeCombat/)
  })

  it("plans inventory writes for victory loot and spent items", () => {
    const before = [
      {
        id: "potion-1",
        player_id: PLAYER_ID,
        item_name: "Potion of Healing",
        item_type: "potion",
        description: "",
        quantity: 1,
        damage: null,
        armor_bonus: 0,
        is_equipped: false,
        value_gp: 50,
        weight_lb: 1,
        slot: null,
        rarity: null,
        damage_type: null,
        properties: null,
        created_at: new Date().toISOString(),
      },
    ] as InventoryItem[]
    const writes = inventoryWritesFromCombat(before, [
      {
        id: "i_salt_glass_bead",
        name: "Salt glass bead",
        itemType: "gear",
        equipped: false,
        quantity: 1,
      },
    ])
    expect(writes).toEqual(
      expect.arrayContaining([
        { op: "delete", id: "potion-1" },
        expect.objectContaining({ op: "insert", name: "Salt glass bead", quantity: 1 }),
      ]),
    )
  })

  it("persists HP, AC, spell slots, gold, and XP from an authoritative fight", async () => {
    const started = resolveAuthoritativeCombatTurn({
      memory: fixture.state!.session.story_memory as Record<string, unknown>,
      player: playerSnap,
      inventory: bag,
      spells: [],
      command: { type: "start", enemy: { ...enemy, maxHp: 1, ac: 1 }, ownerPlayerId: PLAYER_ID, seed: "persist" },
      rng: sequenceRng([20, 1]),
    })
    fixture.state!.session.story_memory = started.memory
    const wounded = {
      ...started.encounter,
      order: [PLAYER_ID, "dock-thug"],
      turnIndex: 0,
      fighters: started.encounter.fighters.map((fighter) =>
        fighter.team === "enemy" ? { ...fighter, hp: 1, ac: 1 } : fighter,
      ),
    }
    fixture.state!.session.story_memory = { ...started.memory, combat: wounded }
    const { actRegisteredCombatTurn } = await import("@/app/actions/registered-combat-actions")
    const result = await actRegisteredCombatTurn(SESSION_ID, { kind: "attack", targetId: "dock-thug" })
    expect(result.refused).toBeUndefined()
    expect(fixture.state!.player.hit_points).toBe(result.player.hit_points)
    expect(fixture.state!.player.armor_class).toBe(result.player.armor_class)
    expect(fixture.state!.player.spell_slots).toEqual(result.player.spell_slots)
    if (result.encounter.status === "victory") {
      expect(fixture.state!.player.gold).toBeGreaterThan(4)
      expect(fixture.state!.player.experience_points).toBeGreaterThan(0)
    }
    const persist = fs.readFileSync("app/actions/registered-combat-actions.ts", "utf8")
    expect(persist).toMatch(/hit_points: input\.result\.player\.hp/)
    expect(persist).toMatch(/armor_class: input\.result\.player\.storedAc/)
    expect(persist).toMatch(/spell_slots: input\.result\.player\.spellSlots/)
    expect(persist).toMatch(/gold: input\.result\.player\.gold/)
    expect(persist).toMatch(/experience_points: input\.result\.player\.xp/)
    expect(persist).toMatch(/inventoryWritesFromCombat/)
  })

  it("rejects client-only patchExploreCombat writes", async () => {
    const { patchExploreCombat } = await import("@/app/actions/explore-state-actions")
    await expect(
      patchExploreCombat(SESSION_ID, {
        encounterId: "client-only",
        ownerPlayerId: PLAYER_ID,
        status: "active",
      } as never),
    ).rejects.toThrow(/ENCOUNTER_NOT_REGISTERED/)
    const explore = (fixture.state!.session.story_memory as { explore?: { combat?: unknown } }).explore
    expect(explore?.combat).toBeUndefined()
  })

  it("writes players.armor_class after equip and drop", async () => {
    const { setItemEquipped, dropInventoryItem } = await import("@/app/actions/inventory-actions")
    await setItemEquipped(SESSION_ID, ARMOR_ID, true)
    expect(fixture.state!.player.armor_class).toBe(armoredAc())
    await dropInventoryItem(SESSION_ID, ARMOR_ID)
    expect(fixture.state!.player.armor_class).toBe(unarmoredAc())
  })

  it("mounts CombatPanel and feeds SceneStage from the registered encounter", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    const story = fs.readFileSync("components/play/play-story-column.tsx", "utf8")
    const session = fs.readFileSync("hooks/use-play-session.ts", "utf8")
    expect(story).toMatch(/CombatPanel/)
    expect(session).toMatch(/sceneStageCombatFromEncounter/)
    expect(board).toMatch(/combat=\{playSession\.combat\}/)
    expect(board).toMatch(/StageSlot/)
    expect(fs.readFileSync("components/play/stage-slot.tsx", "utf8")).toMatch(/combat=\{combat\}/)
    expect(board.split("\n").length).toBeLessThanOrEqual(300)
  })
})
