import { describe, expect, it } from "vitest"
import { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
import { readRegisteredCombat } from "@/lib/game/combat/persist"
import { sequenceRng } from "@/lib/game/combat/rng"
import type { CombatGearItem, CombatPlayerSnapshot, CombatSpellOption } from "@/lib/game/combat/types"

const player: CombatPlayerSnapshot = {
  id: "p1",
  name: "Mira",
  characterClass: "wizard",
  level: 1,
  hp: 10,
  maxHp: 10,
  storedAc: 10,
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 16,
  wisdom: 10,
  charisma: 10,
  spellSlots: { "1": 2 },
  spellSlotsMax: { "1": 2 },
  gold: 1,
  xp: 0,
}

const inventory: CombatGearItem[] = [
  { id: "dagger", name: "Dagger", itemType: "weapon", equipped: true, quantity: 1 },
]

const spells: CombatSpellOption[] = [
  { id: "fire_bolt", name: "Fire Bolt", level: 0, damage: "1d10", attack: true },
]

const enemy = {
  id: "e1",
  name: "Dock thug",
  enemyId: "dock-thug",
  ac: 12,
  maxHp: 4,
  dexMod: 1,
  attackBonus: 3,
  damageExpr: "1d6+1",
}

describe("applyAuthoritativeCombat", () => {
  it("registers the encounter in memory on start", () => {
    const result = applyAuthoritativeCombat({
      memory: {},
      player,
      inventory,
      spells,
      command: { type: "start", enemy, ownerPlayerId: "p1", seed: "auth-seed" },
      rng: sequenceRng([16, 5]),
    })
    expect(readRegisteredCombat(result.memory)?.id).toBeTruthy()
    expect(result.encounter.registered).toBe(true)
  })

  it("refuses to act on a client-only encounter that was never registered", () => {
    const result = applyAuthoritativeCombat({
      memory: {},
      player,
      inventory,
      spells,
      command: { type: "act", action: { kind: "attack", targetId: "e1" } },
      rng: sequenceRng([12, 4]),
    })
    expect(result.refused).toMatch(/REGISTER|ENCOUNTER|COMBAT/)
  })

  it("lands victory loot in the returned inventory", () => {
    const started = applyAuthoritativeCombat({
      memory: {},
      player,
      inventory,
      spells,
      command: { type: "start", enemy, ownerPlayerId: "p1", seed: "loot-seed" },
      rng: sequenceRng([20, 1]),
    })
    const wounded = {
      ...started,
      encounter: {
        ...started.encounter,
        order: ["p1", "e1"],
        turnIndex: 0,
        fighters: started.encounter.fighters.map((f) =>
          f.team === "enemy" ? { ...f, hp: 1, ac: 1 } : f,
        ),
      },
    }
    const memory = { ...started.memory, combat: wounded.encounter }
    const result = applyAuthoritativeCombat({
      memory,
      player: wounded.player,
      inventory: wounded.inventory,
      spells,
      command: { type: "act", action: { kind: "attack", targetId: "e1" } },
      rng: sequenceRng([19, 6]),
    })
    expect(result.encounter.status).toBe("victory")
    expect(result.inventory.length).toBeGreaterThan(inventory.length)
    expect(result.player.gold).toBeGreaterThan(player.gold)
  })
})
