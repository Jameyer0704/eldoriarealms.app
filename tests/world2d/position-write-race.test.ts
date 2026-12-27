import { beforeEach, describe, expect, it, vi } from "vitest"
import { mergeExploreIntoStoryMemory } from "@/lib/game/explore/merge-explore-memory"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"

const SESSION_ID = "12121212-1212-4121-8121-121212121212"
const PLAYER_ID = "34343434-3434-4343-8343-343434343434"
const USER_ID = "user-write-race"

const fixture = vi.hoisted(() => ({
  state: null as MemoryDbState | null,
  raced: false,
}))

vi.mock("@/lib/auth", () => ({
  requirePlayUser: async () => ({ id: USER_ID }),
}))
vi.mock("@/lib/db/index", () => ({
  db: {
    select: (projection?: Record<string, unknown>) => {
      const inner = createMemoryDb(fixture.state!).select(projection)
      return {
        from: (table: unknown) => {
          const chain = inner.from(table)
          const originalLimit = chain.limit
          chain.limit = async () => {
            const rows = await originalLimit()
            if (!fixture.raced && fixture.state) {
              fixture.raced = true
              const memory = {
                ...((fixture.state.session.story_memory ?? {}) as Record<string, unknown>),
              }
              memory.questProgress = [
                {
                  questId: "q_daily_letters",
                  status: "complete",
                  currentStepIds: [],
                  doneStepIds: ["pickup", "deliver"],
                  branchChoices: {},
                  updatedTurn: 5,
                  completionCount: 1,
                },
              ]
              memory.grantedQuestRewardKeys = ["q_daily_letters:1"]
              fixture.state.session.story_memory = mergeExploreIntoStoryMemory(memory, {
                takenLoot: ["harbor-crate"],
              })
            }
            return rows
          }
          return chain
        },
      }
    },
    update: (...args: unknown[]) => createMemoryDb(fixture.state!).update(...(args as [])),
    insert: (...args: unknown[]) => createMemoryDb(fixture.state!).insert(...(args as [])),
    delete: (...args: unknown[]) => createMemoryDb(fixture.state!).delete(...(args as [])),
    transaction: (run: (tx: unknown) => Promise<unknown>) =>
      createMemoryDb(fixture.state!).transaction(run),
  },
}))

describe("world2d position write race", () => {
  beforeEach(() => {
    fixture.raced = false
    fixture.state = {
      session: {
        id: SESSION_ID,
        owner_user_id: USER_ID,
        story_memory: {
          explore: {
            pos: {},
            shops: {},
            takenLoot: [],
            mode: "explore",
            world2d: { regionId: "harbor_estuary", tileX: 45, tileY: 28, facing: "down" },
          },
        },
      },
      player: {
        id: PLAYER_ID,
        session_id: SESSION_ID,
        user_id: USER_ID,
      },
      items: [],
    }
  })

  it("keeps a concurrent quest/explore patch when a position save writes the whole story_memory", async () => {
    const { persistWorld2dPosition } = await import("@/app/actions/world2d-position-actions")
    await persistWorld2dPosition(SESSION_ID, {
      regionId: "harbor_estuary",
      tileX: 46,
      tileY: 28,
      facing: "right",
    })

    const memory = fixture.state!.session.story_memory as {
      questProgress?: unknown
      grantedQuestRewardKeys?: unknown
      explore?: { takenLoot?: string[]; world2d?: { tileX: number; tileY: number } }
    }

    expect(memory.explore?.world2d).toMatchObject({ tileX: 46, tileY: 28 })
    expect(memory.questProgress).toEqual([
      expect.objectContaining({ questId: "q_daily_letters", status: "complete" }),
    ])
    expect(memory.grantedQuestRewardKeys).toEqual(["q_daily_letters:1"])
    expect(memory.explore?.takenLoot).toEqual(["harbor-crate"])
  })
})
