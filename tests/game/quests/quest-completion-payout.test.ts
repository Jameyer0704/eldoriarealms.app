import { readFileSync } from "node:fs"
import path from "node:path"
import { beforeEach, describe, expect, it, vi } from "vitest"
import { calculateQuestRewards } from "@/lib/game/quests/rewards"
import { questDefById } from "@/lib/game/quests/authored"
import { createMemoryDb, type MemoryDbState } from "@/tests/helpers/memory-db"

const SESSION_ID = "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa"
const PLAYER_ID = "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb"
const USER_ID = "user-quest-payout"
const QUEST_ID = "q_daily_letters"

const fixture = vi.hoisted(() => ({
  state: null as MemoryDbState | null,
}))

vi.mock("@/lib/auth", () => ({
  requirePlayUser: async () => ({ id: USER_ID }),
  requireSignedInAccount: async () => ({ id: USER_ID }),
  getUserId: async () => USER_ID,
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

function completedMemory() {
  return {
    questProgress: [
      {
        questId: QUEST_ID,
        status: "complete",
        currentStepIds: [],
        doneStepIds: ["pickup", "deliver"],
        branchChoices: {},
        updatedTurn: 4,
        completionCount: 1,
        lastCompletedTurn: 4,
      },
    ],
  }
}

describe("quest completion payout", () => {
  beforeEach(() => {
    fixture.state = {
      session: {
        id: SESSION_ID,
        owner_user_id: USER_ID,
        story_memory: completedMemory(),
      },
      player: {
        id: PLAYER_ID,
        session_id: SESSION_ID,
        user_id: USER_ID,
        experience_points: 1000,
        gold: 10,
        level: 2,
      },
      items: [],
    }
  })

  it("credits quest-data XP once and ignores a replay, double-click, and concurrent calls", async () => {
    const { creditQuestCompletionRewards } = await import("@/app/actions/quest-reward-actions")
    const def = questDefById(QUEST_ID)!
    const expectedXp = calculateQuestRewards(def).xp!
    const expectedGold = calculateQuestRewards(def).gold!

    const first = await creditQuestCompletionRewards(SESSION_ID, { questId: QUEST_ID })
    expect(first.credited).toBe(true)
    expect(fixture.state!.player.experience_points).toBe(1000 + expectedXp)
    expect(fixture.state!.player.gold).toBe(10 + expectedGold)

    const replay = await creditQuestCompletionRewards(SESSION_ID, { questId: QUEST_ID })
    expect(replay.credited).toBe(false)
    expect(fixture.state!.player.experience_points).toBe(1000 + expectedXp)

    fixture.state!.player.experience_points = 1000
    fixture.state!.player.gold = 10
    fixture.state!.session.story_memory = completedMemory()
    const [clickA, clickB] = await Promise.all([
      creditQuestCompletionRewards(SESSION_ID, { questId: QUEST_ID }),
      creditQuestCompletionRewards(SESSION_ID, { questId: QUEST_ID }),
    ])
    expect([clickA.credited, clickB.credited].filter(Boolean)).toHaveLength(1)
    expect(fixture.state!.player.experience_points).toBe(1000 + expectedXp)
    expect(fixture.state!.player.gold).toBe(10 + expectedGold)

    const ledger = (fixture.state!.session.story_memory as { questRewardLedger?: Record<string, unknown> })
      .questRewardLedger
    expect(ledger?.[`${QUEST_ID}:1:${PLAYER_ID}`]).toBeTruthy()
  })

  it("does not let the client choose the XP or gold amount", async () => {
    const { creditQuestCompletionRewards } = await import("@/app/actions/quest-reward-actions")
    const def = questDefById(QUEST_ID)!
    const expectedXp = calculateQuestRewards(def).xp!

    await creditQuestCompletionRewards(SESSION_ID, {
      questId: QUEST_ID,
      xp: 9999,
      gold: 9999,
      characterId: "someone-else",
    })

    expect(fixture.state!.player.experience_points).toBe(1000 + expectedXp)
    expect(fixture.state!.player.experience_points).not.toBe(1000 + 9999)
    expect(fixture.state!.player.gold).not.toBe(10 + 9999)
    expect(fixture.state!.player.id).toBe(PLAYER_ID)
  })

  it("does not pay a 150-XP credit twice when the same completion is replayed", async () => {
    const { creditQuestCompletionRewards } = await import("@/app/actions/quest-reward-actions")
    fixture.state!.session.story_memory = {
      questProgress: [
        {
          questId: "q_rv_bridge_ledger",
          status: "complete",
          currentStepIds: [],
          doneStepIds: ["meet_kael"],
          branchChoices: {},
          updatedTurn: 2,
          completionCount: 1,
          lastCompletedTurn: 2,
        },
      ],
    }
    fixture.state!.player.experience_points = 1000

    const questXp = calculateQuestRewards(questDefById("q_rv_bridge_ledger")!).xp!
    await creditQuestCompletionRewards(SESSION_ID, { questId: "q_rv_bridge_ledger", xp: 150 })
    const afterFirst = fixture.state!.player.experience_points as number
    expect(afterFirst).toBe(1000 + questXp)
    expect(afterFirst).not.toBe(1150)
    await creditQuestCompletionRewards(SESSION_ID, { questId: "q_rv_bridge_ledger", xp: 150 })
    expect(fixture.state!.player.experience_points).toBe(afterFirst)
    expect(fixture.state!.player.experience_points).not.toBe(1150)
  })

  it("live DM XP application keys the award and does not trust a client amount", () => {
    const engine = readFileSync(path.join(process.cwd(), "app/actions/game-engine-actions.ts"), "utf8")
    const commit = readFileSync(path.join(process.cwd(), "lib/game/turn/turn-commit.ts"), "utf8")
    const credit = readFileSync(path.join(process.cwd(), "lib/game/quests/completion-credit.ts"), "utf8")
    expect(`${engine}\n${commit}\n${credit}`).toMatch(/questRewardLedger|grantedQuestRewardKeys|creditQuestCompletions/)
    expect(`${engine}\n${commit}\n${credit}`).toMatch(/calculateQuestRewards|questDefById|creditQuestCompletions/)
    expect(engine).not.toMatch(/experience_points:\s*newXp/)
    expect(commit).not.toMatch(/experience_points:\s*newXp/)
  })
})
