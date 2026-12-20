import { describe, it, beforeEach, expect, vi } from "vitest"
import { createCharacter } from "@/app/actions/character-actions"
import { gameSessions, players } from "@/lib/db/schema"

const f = vi.hoisted(() => ({
  hero: { id: "seat", character_name: null } as Record<string, unknown> | undefined,
  inventory: [] as unknown[],
  lock: vi.fn(),
  fail: false,
}))
vi.mock("@/lib/auth", () => ({ requireSignedInAccount: async () => ({ id: "fixture" }) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db/index", () => ({
  db: {
    transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      let seat = structuredClone(f.hero)
      const items: unknown[] = []
      const result = await run({
        select: () => ({
          from: (table: unknown) => ({
            where: () => {
              if (table === gameSessions) {
                return Promise.resolve([{ memory: {}, seats: 1 }])
              }
              return {
                for: (mode: string) => {
                  f.lock(mode)
                  return Promise.resolve(seat ? [seat] : [])
                },
              }
            },
          }),
        }),
        insert: () => ({ values: (rows: unknown[]) => items.push(...rows) }),
        update: () => ({
          set: (row: object) => ({
            where: () => ({
              returning: () => {
                if (f.fail) throw new Error("fixture write failed")
                seat = { ...seat, ...row }
                return [seat]
              },
            }),
          }),
        }),
      })
      f.hero = seat
      f.inventory.push(...items)
      return result
    },
  },
}))
const input = {
  session_id: "thread",
  character_name: "Mira",
  character_class: "Bard",
  character_race: "Human",
  strength: 10,
  dexterity: 12,
  constitution: 14,
  wisdom: 13,
  intelligence: 8,
  charisma: 15,
} as const

describe("atomic hero creation with synthetic rows", () => {
  beforeEach(() => {
    f.hero = { id: "seat", character_name: null }
    f.inventory = []
    f.lock.mockClear()
    f.fail = false
  })

  it("keeps the first hero and issues one loadout after a lost acknowledgement", async () => {
    const saved = await createCharacter(input)
    const count = f.inventory.length
    expect(count).toBeGreaterThan(0)
    expect(saved.character_name).toBe("Mira")
    const retry = await createCharacter({ ...input, character_name: "Second tab" })
    expect(retry).toEqual(saved)
    expect(f.lock).toHaveBeenCalledWith("update")
    expect(f.inventory).toHaveLength(count)
  })

  it("keeps the kit inside the same commit as the hero", async () => {
    f.fail = true
    await expect(createCharacter(input)).rejects.toThrow("fixture write failed")
    expect(f.inventory).toEqual([])
    expect(f.hero?.character_name).toBeNull()
    f.fail = false
    expect((await createCharacter(input)).character_name).toBe("Mira")
  })

  it("does not issue a kit without a seat", async () => {
    f.hero = undefined
    await expect(createCharacter(input)).rejects.toThrow("Player not found")
    expect(f.inventory).toEqual([])
  })
})
