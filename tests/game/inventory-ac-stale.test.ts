import { beforeEach, describe, expect, it, vi } from "vitest"
import { startingArmorClass, abilityModifier } from "@/lib/game/progression"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"

const SESSION_ID = "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
const PLAYER_ID = "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
const USER_ID = "user-ac-stale"
const ARMOR_ID = "armor-chain"

const fixture = vi.hoisted(() => ({
  state: null as MemoryDbState | null,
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

describe("single-item equip and drop armor class", () => {
  beforeEach(() => {
    fixture.state = {
      session: {
        id: SESSION_ID,
        story_memory: { heldItemIds: [] },
      },
      player: {
        id: PLAYER_ID,
        session_id: SESSION_ID,
        user_id: USER_ID,
        character_class: "fighter",
        dexterity: 14,
        constitution: 12,
        wisdom: 10,
        armor_class: unarmoredAc(),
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

  it("recomputes AC after equip, then again after drop", { timeout: 15000 }, async () => {
    const { setItemEquipped, dropInventoryItem } = await import("@/app/actions/inventory-actions")
    await setItemEquipped(SESSION_ID, ARMOR_ID, true)
    expect(fixture.state!.player.armor_class).toBe(armoredAc())

    await dropInventoryItem(SESSION_ID, ARMOR_ID)
    expect(fixture.state!.items).toHaveLength(0)
    expect(fixture.state!.player.armor_class).toBe(unarmoredAc())
  })

  it("recomputes AC when equipped armor is dropped without unequipping first", { timeout: 15000 }, async () => {
    const { setItemEquipped, dropInventoryItem } = await import("@/app/actions/inventory-actions")
    await setItemEquipped(SESSION_ID, ARMOR_ID, true)
    expect(fixture.state!.items[0]?.is_equipped).toBe(true)
    expect(fixture.state!.player.armor_class).toBe(armoredAc())

    await dropInventoryItem(SESSION_ID, ARMOR_ID)
    expect(fixture.state!.items).toHaveLength(0)
    expect(fixture.state!.player.armor_class).toBe(unarmoredAc())
  })
})
