import { describe, it, beforeEach, expect, vi } from "vitest"
import { createCharacter } from "@/app/actions/character-actions"
import { gameSessions } from "@/lib/db/schema"

const f = vi.hoisted(() => ({
  hero: { id: "seat", character_name: null } as Record<string, unknown> | undefined,
}))
vi.mock("@/lib/auth", () => ({ requireSignedInAccount: async () => ({ id: "fixture" }) }))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db/index", () => ({
  db: {
    transaction: async (run: (tx: unknown) => Promise<unknown>) => {
      return run({
        select: () => ({
          from: (table: unknown) => ({
            where: () => {
              if (table === gameSessions) return Promise.resolve([{ memory: {}, seats: 1 }])
              return {
                for: () => Promise.resolve(f.hero ? [f.hero] : []),
              }
            },
          }),
        }),
        insert: () => ({ values: () => undefined }),
        update: () => ({
          set: (row: object) => ({
            where: () => ({
              returning: () => [{ ...f.hero, ...row }],
            }),
          }),
        }),
      })
    },
  },
}))

describe("createCharacter rejects untrusted payloads", () => {
  beforeEach(() => {
    f.hero = { id: "seat", character_name: null }
  })

  it("does not write an unknown race or illegal scores", async () => {
    await expect(
      createCharacter({
        session_id: "thread",
        character_name: "Mira",
        character_class: "Bard",
        character_race: "Nope" as "Human",
        strength: 10,
        dexterity: 12,
        constitution: 14,
        wisdom: 13,
        intelligence: 8,
        charisma: 15,
      }),
    ).rejects.toThrow("Character details are invalid.")

    await expect(
      createCharacter({
        session_id: "thread",
        character_name: "Mira",
        character_class: "Bard",
        character_race: "Human",
        strength: 99,
        dexterity: 12,
        constitution: 14,
        wisdom: 13,
        intelligence: 8,
        charisma: 15,
      }),
    ).rejects.toThrow("Character details are invalid.")
  })
})
