import { describe, expect, it } from "vitest"
import {
  persistCombatEncounter,
  readRegisteredCombat,
  registerCombatEncounter,
  rejectClientCombatPatch,
} from "@/lib/game/combat/persist"
import type { CombatEncounter } from "@/lib/game/combat/types"

function encounter(overrides: Partial<CombatEncounter> = {}): CombatEncounter {
  return {
    id: "enc-1",
    registered: true,
    ownerPlayerId: "p1",
    revision: 1,
    seed: "server-seed",
    status: "active",
    round: 1,
    turnIndex: 0,
    order: ["p1", "e1"],
    fighters: [
      {
        id: "p1",
        name: "Mira",
        team: "player",
        hp: 12,
        maxHp: 12,
        ac: 16,
        initiative: 14,
        dexMod: 2,
        attackBonus: 5,
        damageExpr: "1d8+3",
      },
      {
        id: "e1",
        name: "Dock thug",
        team: "enemy",
        enemyId: "dock-thug",
        hp: 10,
        maxHp: 10,
        ac: 12,
        initiative: 11,
        dexMod: 1,
        attackBonus: 3,
        damageExpr: "1d6+1",
      },
    ],
    playerDefending: false,
    lastRoll: null,
    lastFeedback: null,
    loot: [],
    gold: 0,
    xp: 0,
    ...overrides,
  }
}

describe("combat persistence", () => {
  it("round-trips a server-registered encounter through story memory", () => {
    const memory = registerCombatEncounter({}, encounter())
    const restored = readRegisteredCombat(JSON.parse(JSON.stringify(memory)))
    expect(restored?.id).toBe("enc-1")
    expect(restored?.fighters[1]?.hp).toBe(10)
    expect(restored?.registered).toBe(true)
  })

  it("clears a finished encounter from memory", () => {
    const memory = registerCombatEncounter({}, encounter())
    const cleared = persistCombatEncounter(memory, encounter({ status: "victory" }))
    expect(readRegisteredCombat(cleared)).toBeNull()
  })

  it("rejects a client-authored encounter the server never registered", () => {
    const client = encounter({ seed: "client-only", registered: true })
    const result = rejectClientCombatPatch({}, client)
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.reason).toMatch(/REGISTER|ENCOUNTER|COMBAT/)
  })

  it("rejects a client patch that does not match the registered encounter id", () => {
    const memory = registerCombatEncounter({}, encounter())
    const result = rejectClientCombatPatch(memory, encounter({ id: "forged" }))
    expect(result.ok).toBe(false)
  })

  it("accepts a matching registered encounter for persistence", () => {
    const memory = registerCombatEncounter({}, encounter())
    const result = rejectClientCombatPatch(memory, encounter({ revision: 2 }))
    expect(result.ok).toBe(true)
  })
})
