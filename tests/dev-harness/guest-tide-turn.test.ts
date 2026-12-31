/**
 * Guest sunken-court turns persist lastTurn.capturedAt as ISO text.
 * The SQLite harness must not rewrite that stamp before the JSON compare.
 */
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest"

type Jar = Record<string, string>
const jar: Jar = {}
const reqHeaders = new Headers({ "x-forwarded-for": "203.0.113.10", "user-agent": "harness-test" })

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (jar[name] !== undefined ? { name, value: jar[name] } : undefined),
    getAll: () => Object.entries(jar).map(([name, value]) => ({ name, value })),
    has: (name: string) => jar[name] !== undefined,
    set: (name: string, value: string) => {
      jar[name] = value
    },
    delete: (name: string) => {
      delete jar[name]
    },
  }),
  headers: async () => {
    const h = new Headers(reqHeaders)
    const cookie = Object.entries(jar)
      .map(([k, v]) => k + "=" + v)
      .join("; ")
    if (cookie) h.set("cookie", cookie)
    return h
  },
}))
vi.mock("next/cache", () => ({ revalidatePath: vi.fn(), revalidateTag: vi.fn() }))

describe("guest tide turn", () => {
  beforeAll(() => {
    vi.stubEnv("ELDORIA_DEV_HARNESS", "1")
    vi.stubEnv("NODE_ENV", "test")
    vi.stubEnv("DATABASE_URL", "")
    vi.resetModules()
  })
  afterAll(() => {
    vi.unstubAllEnvs()
  })

  it("commits narration for a guest sunken-court turn", { timeout: 60000 }, async () => {
    const { installOfflineNarrator } = await import("@/lib/dev-harness/offline-narrator")
    installOfflineNarrator()
    const guest = await import("@/app/actions/guest-actions")
    const res = await guest.beginGuestSoloPlay({ accepted: true, pageUrl: "http://localhost:3000/" })
    expect(res.ok).toBe(true)
    if (!res.ok) return
    const { db } = await import("@/lib/db/index")
    const { players } = await import("@/lib/db/schema")
    const { eq } = await import("drizzle-orm")
    await db
      .update(players)
      .set({
        character_name: "Lady Vesper",
        character_class: "Sorcerer",
        character_race: "Half-Elf",
        location: "Harbor Docks",
      })
      .where(eq(players.session_id, res.sessionId))
    const { prepareGameStoryOpening, sendPlayerAction } = await import("@/app/actions/game-engine-actions")
    const { getGameEvents } = await import("@/app/actions/game-actions")
    await prepareGameStoryOpening(res.sessionId)
    await sendPlayerAction(res.sessionId, "I look around the quay.")
    const events = await getGameEvents(res.sessionId)
    expect(events.some((event) => event.event_type === "narration" && /Lantern light/.test(String(event.message)))).toBe(
      true,
    )
  })
})
