import { describe, expect, it } from "vitest"
import { resolveCombatAction, startRegisteredCombat } from "@/lib/game/combat/engine"
import { sequenceRng } from "@/lib/game/combat/rng"
import type { CombatGearItem, CombatPlayerSnapshot, CombatSpellOption } from "@/lib/game/combat/types"

const player: CombatPlayerSnapshot = {
  id: "p1",
  name: "Mira",
  characterClass: "wizard",
  level: 1,
  hp: 8,
  maxHp: 8,
  storedAc: 10,
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 16,
  wisdom: 10,
  charisma: 10,
  spellSlots: { "1": 2 },
  spellSlotsMax: { "1": 2 },
  gold: 3,
  xp: 0,
}

const inventory: CombatGearItem[] = [
  {
    id: "dagger",
    name: "Dagger",
    itemType: "weapon",
    equipped: true,
    quantity: 1,
  },
  {
    id: "potion",
    name: "Potion of Healing",
    itemType: "potion",
    equipped: false,
    quantity: 1,
    healExpr: "2d4+2",
  },
]

const spells: CombatSpellOption[] = [
  { id: "fire_bolt", name: "Fire Bolt", level: 0, damage: "1d10", attack: true },
  { id: "magic_missile", name: "Magic Missile", level: 1, damage: "3d4+3", attack: false },
  { id: "cure_wounds", name: "Cure Wounds", level: 1, healing: "1d8", attack: false },
]

function start(rngFaces: number[]) {
  return startRegisteredCombat({
    player,
    inventory,
    spells,
    enemy: {
      id: "e1",
      name: "Dock thug",
      enemyId: "dock-thug",
      ac: 12,
      maxHp: 10,
      dexMod: 1,
      attackBonus: 3,
      damageExpr: "1d6+1",
    },
    ownerPlayerId: "p1",
    seed: "engine-seed",
    rng: sequenceRng(rngFaces),
  })
}

describe("startRegisteredCombat", () => {
  it("registers an encounter and uses gear AC rather than a stale stored AC", () => {
    const armored: CombatGearItem[] = [
      ...inventory,
      {
        id: "mail",
        name: "Chain Mail",
        itemType: "armor",
        equipped: true,
        quantity: 1,
        armorBonus: 16,
        armorCategory: "heavy",
      },
    ]
    const started = startRegisteredCombat({
      player: { ...player, storedAc: 10 },
      inventory: armored,
      spells,
      enemy: {
        id: "e1",
        name: "Dock thug",
        enemyId: "dock-thug",
        ac: 12,
        maxHp: 10,
        dexMod: 1,
        attackBonus: 3,
        damageExpr: "1d6+1",
      },
      ownerPlayerId: "p1",
      seed: "ac-seed",
      rng: sequenceRng([18, 4]),
    })
    const hero = started.encounter.fighters.find((f) => f.team === "player")
    expect(started.encounter.registered).toBe(true)
    expect(hero?.ac).toBe(16)
    expect(started.player.storedAc).toBe(16)
  })

  it("exposes SceneStage combat data for the living enemy", () => {
    const started = start([15, 8])
    expect(started.stageCombat).toMatchObject({
      name: "Dock thug",
      enemyId: "dock-thug",
      hp: 10,
      maxHp: 10,
    })
  })
})

describe("resolveCombatAction", () => {
  it("shows a d20 breakdown and applies weapon damage on a hit", () => {
    const started = start([20, 1, 15, 6])
    const playerFirst = {
      ...started,
      encounter: {
        ...started.encounter,
        order: ["p1", "e1"],
        turnIndex: 0,
      },
    }
    const result = resolveCombatAction({
      encounter: playerFirst.encounter,
      player: playerFirst.player,
      inventory: playerFirst.inventory,
      spells,
      action: { kind: "attack", targetId: "e1" },
      rng: sequenceRng([15, 6, 4, 2]),
    })
    expect(result.refused).toBeUndefined()
    expect(result.encounter.lastRoll?.natural).toBe(15)
    expect(result.encounter.lastRoll?.modifiers.length).toBeGreaterThan(0)
    expect(result.encounter.lastFeedback?.kind).toBe("damage")
    const enemy = result.encounter.fighters.find((f) => f.team === "enemy")
    expect(enemy!.hp).toBeLessThan(10)
  })

  it("spends a spell slot when a leveled spell is cast", () => {
    const started = start([20, 1])
    const result = resolveCombatAction({
      encounter: { ...started.encounter, order: ["p1", "e1"], turnIndex: 0 },
      player: started.player,
      inventory: started.inventory,
      spells,
      action: { kind: "spell", spellId: "magic_missile", targetId: "e1" },
      rng: sequenceRng([2, 3, 4, 1, 1]),
    })
    expect(result.player.spellSlots["1"]).toBe(1)
    expect(result.encounter.lastFeedback?.kind).toBe("damage")
  })

  it("refuses a leveled spell when no slots remain", () => {
    const started = start([20, 1])
    const result = resolveCombatAction({
      encounter: { ...started.encounter, order: ["p1", "e1"], turnIndex: 0 },
      player: { ...started.player, spellSlots: { "1": 0 } },
      inventory: started.inventory,
      spells,
      action: { kind: "spell", spellId: "magic_missile", targetId: "e1" },
      rng: sequenceRng([4, 4, 4]),
    })
    expect(result.refused).toMatch(/slot/i)
    expect(result.player.spellSlots["1"]).toBe(0)
  })

  it("heals from a potion and consumes the item", () => {
    const started = start([20, 1])
    const hurt = { ...started.player, hp: 3 }
    const result = resolveCombatAction({
      encounter: {
        ...started.encounter,
        order: ["p1", "e1"],
        turnIndex: 0,
        fighters: started.encounter.fighters.map((f) => (f.team === "player" ? { ...f, hp: 3 } : f)),
      },
      player: hurt,
      inventory: started.inventory,
      spells,
      action: { kind: "item", itemId: "potion" },
      rng: sequenceRng([3, 4, 1, 1]),
    })
    expect(result.player.hp).toBeGreaterThan(3)
    expect(result.encounter.lastFeedback?.kind).toBe("heal")
    expect(result.inventory.find((item) => item.id === "potion")).toBeUndefined()
  })

  it("raises AC while defending", () => {
    const started = start([20, 1])
    const result = resolveCombatAction({
      encounter: { ...started.encounter, order: ["p1", "e1"], turnIndex: 0 },
      player: started.player,
      inventory: started.inventory,
      spells,
      action: { kind: "defend" },
      rng: sequenceRng([2, 1]),
    })
    expect(result.encounter.playerDefending).toBe(true)
    expect(result.encounter.lastFeedback?.kind).toBe("defend")
  })

  it("ends in victory with loot when the last enemy falls", () => {
    const started = start([20, 1])
    const result = resolveCombatAction({
      encounter: {
        ...started.encounter,
        order: ["p1", "e1"],
        turnIndex: 0,
        fighters: started.encounter.fighters.map((f) =>
          f.team === "enemy" ? { ...f, hp: 1, ac: 1 } : f,
        ),
      },
      player: started.player,
      inventory: started.inventory,
      spells,
      action: { kind: "attack", targetId: "e1" },
      rng: sequenceRng([18, 8]),
    })
    expect(result.encounter.status).toBe("victory")
    expect(result.encounter.loot.length).toBeGreaterThan(0)
    expect(result.inventory.some((item) => item.id !== "dagger" && item.id !== "potion")).toBe(true)
  })

  it("records an enemy intent hint on the foe", () => {
    const started = start([10, 18])
    const enemy = started.encounter.fighters.find((f) => f.team === "enemy")
    expect(enemy?.intent?.label).toBeTruthy()
  })
})
