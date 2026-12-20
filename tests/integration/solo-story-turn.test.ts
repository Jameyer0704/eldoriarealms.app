/**
 * Solo PG-13/mature path: opening prep + DM stream must yield narration when AI is configured.
 * Uses in-memory DB mocks — no Postgres required.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import { resetXaiFailoverForTests } from "@/lib/ai/xai-failover"

const SESSION_ID = "11111111-1111-4111-8111-111111111111"
const PLAYER_ID = "22222222-2222-4222-8222-222222222222"
const USER_ID = "user-solo-test"

type Row = Record<string, unknown>
const events: Row[] = []
const sessions: Row[] = [
  {
    id: SESSION_ID,
    status: "playing",
    content_mode: "standard",
    story_memory: null,
    max_players: 1,
    current_turn_player_id: null,
    story_summary: null,
    summary_events_count: 0,
    updated_at: new Date(),
  },
]
const sessionPlayers: Row[] = [
  {
    id: PLAYER_ID,
    session_id: SESSION_ID,
    user_id: USER_ID,
    character_name: "Aria",
    character_class: "Rogue",
    character_race: "Human",
    background: "urchin",
    alignment: "chaotic good",
    conditions: [],
    hit_points: 10,
    max_hit_points: 10,
    spells: null,
    is_dying: false,
  },
]

vi.mock("@/lib/auth", () => ({
  requireAuth: vi.fn().mockResolvedValue(undefined),
  getUserId: vi.fn().mockResolvedValue(USER_ID),
  isAdultAccount: vi.fn().mockResolvedValue(true),
  isGuest: vi.fn().mockResolvedValue(false),
}))

vi.mock("@/lib/auth/assert-session-access", () => ({
  assertSessionAccess: vi.fn().mockResolvedValue({ userId: USER_ID, role: "owner" }),
}))

vi.mock("@/lib/billing/quota", () => ({
  checkAiQuota: vi.fn().mockResolvedValue({
    allowed: true,
    tier: "free",
    creditSpend: 0,
    window: "day",
  }),
  spendCredits: vi.fn().mockResolvedValue(true),
  recordAiCall: vi.fn().mockResolvedValue(undefined),
}))

vi.mock("@/lib/security/rate-limit", () => ({
  checkRateLimit: vi.fn().mockResolvedValue({ ok: true }),
}))

vi.mock("next/cache", () => ({
  revalidatePath: vi.fn(),
}))

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}))

function makeChain() {
  const pull = () => Promise.resolve(selectQueue.shift() ?? [])
  const chain = {
    from: () => chain,
    where: () => chain,
    orderBy: () => chain,
    limit: () => pull(),
    offset: () => chain,
    set: () => ({ where: () => Promise.resolve() }),
    values: () => Promise.resolve(),
    then: (onFulfilled: (v: unknown) => unknown, onRejected?: (e: unknown) => unknown) =>
      pull().then(onFulfilled, onRejected),
  }
  return chain
}

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => makeChain(),
    insert: () => makeChain(),
    update: () => makeChain(),
    delete: () => makeChain(),
  },
}))

const selectQueue: unknown[][] = []

function queueSelect(rows: unknown[]) {
  selectQueue.push(rows)
}

describe("solo story opening (integration)", () => {
  beforeEach(() => {
    events.length = 0
    selectQueue.length = 0
    resetXaiFailoverForTests()
    process.env.XAI_API_KEY = "xai-test"
    process.env.OPENROUTER_API_KEY = "sk-or-test"
    delete process.env.FORCE_OPENROUTER
  })

  afterEach(() => {
    resetXaiFailoverForTests()
    delete process.env.XAI_API_KEY
    delete process.env.OPENROUTER_API_KEY
  })

  it("prepareGameStoryOpening seeds memory when no narration exists", async () => {
    const { prepareGameStoryOpening } = await import("@/app/actions/game-engine-actions")
    queueSelect([]) // existing narration
    queueSelect(sessionPlayers)
    const prep = await prepareGameStoryOpening(SESSION_ID)
    expect(prep.hasOpening).toBe(false)
    expect(prep.heroName).toBe("Aria")
  })

  it("returns existing opening without re-seeding when narration is already stored", async () => {
    const { prepareGameStoryOpening } = await import("@/app/actions/game-engine-actions")
    queueSelect([{ id: "n1", message: JSON.stringify({ narration: "A full scene.", choices: [] }) }])
    queueSelect([{ story_memory: null }])
    queueSelect([{ character_name: "Aria" }])
    const prep = await prepareGameStoryOpening(SESSION_ID)
    expect(prep.hasOpening).toBe(true)
    expect(prep.heroName).toBe("Aria")
  })
})