/**
 * Fresh Harbor board path: prepareGameStoryOpening must write opening_done
 * even when the unfinished tide skips narration. No live database.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { applyHarborCampaignStart, createEmptyStoryMemory } from "@/lib/game/story-memory"
import { hydrateCanonFields } from "@/lib/game/canon/migrate"
import { tideStart } from "@/lib/game/tideglass"
import { readQuestFlags, readQuestProgress } from "@/lib/game/quests/progress"
import { hasQuestFlag } from "@/lib/game/location-presence"
import { recordBossVictoryFlags } from "@/lib/game/explore/combat-memory"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { readExploreTravelWorldState, resolveTravel } from "@/lib/game/explore/travel-resolve"
import type { LocationId } from "@/lib/game/locations"
import type { StoryMemory } from "@/lib/game/story-memory"

function progressHarborQuest(memory: StoryMemory): StoryMemory {
  let next = memory
  const settle = (input: Parameters<typeof settleAuthoredTurnOnSave>[1]) => {
    next = settleAuthoredTurnOnSave(next, input).memory
  }
  settle({
    locationId: "loc_harbor_docks",
    turn: 1,
    presentNpcIds: ["ysra_venn", "orren_vale"],
    storyItemIds: [],
  })
  settle({
    locationId: "loc_harbor_docks",
    turn: 2,
    presentNpcIds: ["ysra_venn", "orren_vale"],
    storyItemIds: [],
    lastChoiceText: "Give the register to Ysra and cast off",
  })
  next = { ...next, explore: { takenLoot: ["hs-salt-glass-bead"] } } as StoryMemory
  settle({
    locationId: "loc_harbor_docks",
    turn: 3,
    presentNpcIds: ["ysra_venn"],
    storyItemIds: [],
  })
  settle({
    locationId: "loc_salt_archive",
    turn: 4,
    presentNpcIds: [],
    storyItemIds: [],
    lastChoiceText: "[DICE ROLL RESULT] Perception Check: d20, total 15 vs DC 13. SUCCESS",
  })
  settle({
    locationId: "loc_maren_manor",
    turn: 5,
    presentNpcIds: ["cael_maren"],
    storyItemIds: [],
    interactedNpcId: "cael_maren",
    questTags: [{ questId: "q_harbor_names_that_fade", stepId: "trace_buyer" }],
  })
  const afterVane = next as unknown as Record<string, unknown>
  recordBossVictoryFlags(afterVane, {
    status: "victory",
    fighters: [{ team: "enemy", hp: 0, bossId: "boss-harbor-bailiff-vane" }],
  } as unknown as ExploreCombatPhase)
  next = afterVane as unknown as StoryMemory
  settle({
    locationId: "loc_harbor_docks",
    turn: 6,
    presentNpcIds: [],
    storyItemIds: [],
  })
  settle({
    locationId: "loc_maren_manor",
    turn: 7,
    presentNpcIds: ["cael_maren"],
    storyItemIds: [],
    lastChoiceText: "heart: Ally publicly with Cael against the Crown clerks",
  })
  return next
}

const SESSION_ID = "11111111-1111-4111-8111-111111111111"
const PLAYER_ID = "22222222-2222-4222-8222-222222222222"
const USER_ID = "user-harbor-opening"

function freshHarborMemory() {
  const memory = hydrateCanonFields(
    applyHarborCampaignStart(
      createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
    ),
  )
  return {
    ...memory,
    starterScenarioId: "sunken-court",
    tideglass: tideStart(),
  }
}

const store = {
  story_memory: freshHarborMemory() as Record<string, unknown>,
  narration: null as { id: string; message: string } | null,
}

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn().mockResolvedValue(undefined),
  requireSignedInAccount: vi.fn().mockResolvedValue({ id: USER_ID }),
  getUserId: vi.fn().mockResolvedValue(USER_ID),
  isAdultAccount: vi.fn().mockResolvedValue(true),
  isAdultUserId: vi.fn().mockResolvedValue(true),
  isGuest: vi.fn().mockResolvedValue(false),
}))

vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: vi.fn().mockResolvedValue({ userId: USER_ID, role: "owner" }),
}))

vi.mock("@/lib/billing/quota", () => ({
  checkAiQuota: vi.fn().mockResolvedValue({ allowed: true, tier: "free", creditSpend: 0, window: "day" }),
  spendCredits: vi.fn().mockResolvedValue(true),
  recordAiCall: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/security/rate-limit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ allowed: true, ok: true }),
}))

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}))

vi.mock("@/lib/db/schema", () => ({
  players: { _: "players" },
  gameSessions: { _: "gameSessions" },
  gameEvents: { _: "gameEvents" },
  gameEngineOutputs: { _: "gameEngineOutputs" },
  inventory: { _: "inventory" },
  user: { _: "user" },
}))

function rowsFor(table: string): unknown[] {
  if (table === "gameEvents") return store.narration ? [store.narration] : []
  if (table === "players") {
    return [{
      id: PLAYER_ID,
      session_id: SESSION_ID,
      user_id: USER_ID,
      character_name: "Aria",
      character_class: "Rogue",
      character_race: "Human",
      conditions: [],
      location: "Harbor Docks",
    }]
  }
  if (table === "gameSessions") return [{ id: SESSION_ID, story_memory: store.story_memory, max_players: 1, status: "playing" }]
  return []
}

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => {
      let table = ""
      const chain = {
        from: (value: { _?: string }) => {
          table = value?._ ?? ""
          return chain
        },
        where: () => chain,
        orderBy: () => chain,
        limit: () => Promise.resolve(rowsFor(table)),
        then: (onFulfilled: (value: unknown) => unknown, onRejected?: (reason: unknown) => unknown) =>
          Promise.resolve(rowsFor(table)).then(onFulfilled, onRejected),
      }
      return chain
    },
    update: () => ({
      set: (patch: { story_memory?: Record<string, unknown> }) => ({
        where: () => {
          if (patch.story_memory) store.story_memory = patch.story_memory
          return Promise.resolve()
        },
      }),
    }),
    insert: () => ({ values: () => Promise.resolve() }),
    delete: () => ({ where: () => Promise.resolve() }),
  },
}))

describe("Harbor opening path writes opening_done", () => {
  beforeEach(() => {
    store.story_memory = freshHarborMemory() as unknown as Record<string, unknown>
    store.narration = null
  })

  afterEach(() => {
    vi.resetModules()
  })

  it("writes opening_done from prepareGameStoryOpening on a fresh unfinished Harbor save with no narration", async () => {
    const { prepareGameStoryOpening } = await import("@/app/actions/game-engine-actions")
    const prep = await prepareGameStoryOpening(SESSION_ID)
    expect(prep.hasOpening).toBe(false)
    expect(store.narration).toBeNull()
    expect(readQuestFlags(store.story_memory)).toContain("opening_done")
    const progress = readQuestProgress(store.story_memory).find((row) => row.questId === "q_harbor_names_that_fade")
    expect(progress?.doneStepIds ?? []).toContain("sign_list")
  })

  it("lets that fresh save progress through chapter_2_complete without calling completeOpeningScene", async () => {
    const { prepareGameStoryOpening } = await import("@/app/actions/game-engine-actions")
    await prepareGameStoryOpening(SESSION_ID)
    const opened = store.story_memory as unknown as StoryMemory
    expect(readQuestFlags(opened)).toContain("opening_done")
    const finished = progressHarborQuest(opened)
    const progress = readQuestProgress(finished).find((row) => row.questId === "q_harbor_names_that_fade")
    expect(progress?.status).toBe("complete")
    expect(readQuestFlags(finished)).toContain("chapter_2_complete")
    expect(hasQuestFlag(finished as unknown as Record<string, unknown>, "chapter_2_complete")).toBe(true)
    const road = resolveTravel(
      { from: "loc-harbor-docks" as LocationId, to: "loc-lantern-bridge" as LocationId, mode: "walk" },
      readExploreTravelWorldState(finished as unknown as Record<string, unknown>, "loc_harbor_docks"),
      finished as unknown as Record<string, unknown>,
    )
    expect(road).toMatchObject({ ok: true, to: "loc_lantern_bridge" })
  })
})
