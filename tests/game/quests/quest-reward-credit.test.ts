import { beforeEach, describe, expect, it, vi } from "vitest"
import { SLICE_MAIN_QUEST, SLICE_MAIN_QUEST_ID } from "@/lib/game/content/quests"
import { gameSessions, players } from "@/lib/db/schema"
import {
  grantQuestRewardFromSession,
  planQuestRewardGrant,
  questRewardCompletionId,
} from "@/lib/game/quests/reward-credit"

const fixture = vi.hoisted(() => ({
  userId: "user-mira",
  session: {} as Record<string, unknown>,
  hero: {} as Record<string, unknown>,
  writes: [] as { table: unknown; data: Record<string, unknown> }[],
}))

vi.mock("@/lib/auth", () => ({
  getUserId: async () => fixture.userId,
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }))
vi.mock("@/lib/db/index", () => ({
  db: {
    transaction: async (run: (tx: unknown) => Promise<unknown>) =>
      run({
        select: () => ({
          from: (table: unknown) => ({
            where: () => ({
              for: () =>
                table === gameSessions
                  ? [structuredClone(fixture.session)]
                  : [structuredClone(fixture.hero)],
            }),
          }),
        }),
        update: (table: unknown) => ({
          set: (data: Record<string, unknown>) => ({
            where: () => {
              fixture.writes.push({ table, data: structuredClone(data) })
              Object.assign(table === players ? fixture.hero : fixture.session, structuredClone(data))
            },
          }),
        }),
      }),
  },
}))

const sessionId = "56c5f789-a68a-4d33-a76b-b1a89d622fe4"
const characterId = "hero-mira"

function completedSliceMemory() {
  return {
    questProgress: [
      {
        questId: SLICE_MAIN_QUEST_ID,
        status: "complete",
        currentStepIds: [],
        doneStepIds: ["meet_kael", "ask_gran", "bridge_choice"],
        branchChoices: { bridge_choice: "stand_with_kael" },
        updatedTurn: 3,
      },
    ],
  }
}

describe("quest reward credit", () => {
  it("keys a completion by quest, stage, and character", () => {
    expect(
      questRewardCompletionId({
        questId: SLICE_MAIN_QUEST_ID,
        stageId: "bridge_choice",
        characterId,
      }),
    ).toBe(`${SLICE_MAIN_QUEST_ID}:bridge_choice:${characterId}`)
  })

  it("pays a completed stage once from quest data and ignores a client amount", () => {
    const first = planQuestRewardGrant({
      memory: completedSliceMemory(),
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
      characterId,
      clientXp: 9999,
      clientGold: 9999,
    })
    expect(first.ok).toBe(true)
    if (!first.ok) return
    expect(first.alreadyPaid).toBe(false)
    expect(first.xp).toBe(SLICE_MAIN_QUEST.rewards.xp)
    expect(first.gold).toBe(SLICE_MAIN_QUEST.rewards.gold)
    expect(first.xp).not.toBe(9999)

    const replay = planQuestRewardGrant({
      memory: first.memory,
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
      characterId,
      clientXp: 9999,
      clientGold: 9999,
    })
    expect(replay.ok).toBe(true)
    if (!replay.ok) return
    expect(replay.alreadyPaid).toBe(true)
    expect(replay.xp).toBe(0)
    expect(replay.gold).toBe(0)
  })

  it("does not record a payout key before the quest is complete", () => {
    const premature = planQuestRewardGrant({
      memory: {
        questProgress: [
          {
            questId: SLICE_MAIN_QUEST_ID,
            status: "active",
            currentStepIds: [],
            doneStepIds: ["meet_kael", "ask_gran", "bridge_choice"],
            branchChoices: { bridge_choice: "stand_with_kael" },
            updatedTurn: 3,
          },
        ],
      },
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
      characterId,
    })
    expect(premature).toEqual({ ok: false, error: "quest_incomplete" })

    const paid = planQuestRewardGrant({
      memory: completedSliceMemory(),
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
      characterId,
    })
    expect(paid.ok).toBe(true)
    if (!paid.ok) return
    expect(paid.alreadyPaid).toBe(false)
    expect(paid.xp).toBe(180)
  })

  it("computes pack quest XP from server quest data", () => {
    const plan = planQuestRewardGrant({
      memory: {
        questProgress: [
          {
            questId: "q_rv_miri_cider_letters",
            status: "complete",
            currentStepIds: [],
            doneStepIds: [
              "miri_rv_arrive",
              "miri_rv_gran",
              "miri_rv_crates",
              "miri_rv_read",
              "miri_rv_confession",
            ],
            branchChoices: {},
            updatedTurn: 5,
          },
        ],
      },
      questId: "q-rv-miri-cider-letters",
      stageId: "miri_rv_confession",
      characterId,
      clientXp: 9999,
    })
    expect(plan.ok).toBe(true)
    if (!plan.ok) return
    expect(plan.xp).toBe(180)
    expect(plan.gold).toBe(0)
    expect(plan.xp).not.toBe(9999)
  })
})

describe("grantQuestRewardFromSession", () => {
  beforeEach(() => {
    fixture.writes = []
    fixture.session = {
      id: sessionId,
      story_memory: completedSliceMemory(),
    }
    fixture.hero = {
      id: characterId,
      session_id: sessionId,
      user_id: fixture.userId,
      experience_points: 10,
      gold: 5,
      level: 1,
    }
  })

  it("credits the session character once and does not pay a replay", async () => {
    const first = await grantQuestRewardFromSession({
      sessionId,
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
      xp: 9999,
      gold: 9999,
    } as { sessionId: string; questId: string; stageId: string })
    expect(first.alreadyPaid).toBe(false)
    expect(first.xp).toBe(180)
    expect(first.gold).toBe(40)
    expect(first.characterId).toBe(characterId)
    expect(first.userId).toBe(fixture.userId)
    expect(fixture.hero.experience_points).toBe(190)
    expect(fixture.hero.gold).toBe(45)

    const replay = await grantQuestRewardFromSession({
      sessionId,
      questId: SLICE_MAIN_QUEST_ID,
      stageId: "bridge_choice",
    })
    expect(replay.alreadyPaid).toBe(true)
    expect(replay.xp).toBe(0)
    expect(replay.gold).toBe(0)
    expect(fixture.hero.experience_points).toBe(190)
    expect(fixture.hero.gold).toBe(45)
  })
})
