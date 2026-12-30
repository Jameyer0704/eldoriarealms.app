import { beforeEach, describe, expect, it, vi } from "vitest"
import { SessionNotFoundError } from "@/lib/auth/assert-session-access"

const assertSessionAccess = vi.fn()
const sessionRows: unknown[][] = []
const playerRows: unknown[][] = []

vi.mock("@/lib/auth", () => ({
  requireSignedInAccount: vi.fn(),
  requirePlayUser: vi.fn(),
  requireAccountUser: vi.fn(),
  getAuthSession: vi.fn(),
  isAdultAccount: vi.fn(),
  isAdultUserId: vi.fn(),
}))

vi.mock("@/lib/auth/guest-session", () => ({
  isGuestEmail: () => false,
}))

vi.mock("@/lib/auth/assert-session-access", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth/assert-session-access")>(
    "@/lib/auth/assert-session-access",
  )
  return {
    ...actual,
    assertSessionAccess: (...args: unknown[]) => assertSessionAccess(...args),
  }
})

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => {
      let kind: "session" | "player" = "session"
      const chain = {
        from: (source: { current_turn_player_id?: unknown }) => {
          kind = "current_turn_player_id" in source ? "session" : "player"
          return chain
        },
        where: () => Promise.resolve(kind === "session" ? (sessionRows.shift() ?? []) : (playerRows.shift() ?? [])),
      }
      return chain
    },
  },
}))

import { getCurrentTurnPlayer } from "@/app/actions/game-actions"

const SESSION = "11111111-1111-4111-8111-111111111111"
const OTHER = "22222222-2222-4222-8222-222222222222"
const PLAYER = "33333333-3333-4333-8333-333333333333"

describe("getCurrentTurnPlayer membership", () => {
  beforeEach(() => {
    assertSessionAccess.mockReset()
    sessionRows.length = 0
    playerRows.length = 0
  })

  it("returns the current player for a session member", async () => {
    assertSessionAccess.mockResolvedValue({ userId: "member", role: "seat" })
    sessionRows.push([{ id: SESSION, current_turn_player_id: PLAYER }])
    playerRows.push([{ id: PLAYER, session_id: SESSION, character_name: "Mira" }])

    const player = await getCurrentTurnPlayer(SESSION)

    expect(assertSessionAccess).toHaveBeenCalledWith(SESSION)
    expect(player).toMatchObject({ id: PLAYER, character_name: "Mira" })
  })

  it("returns not-found for a stranger and does not load the player row", async () => {
    assertSessionAccess.mockRejectedValue(new SessionNotFoundError())

    await expect(getCurrentTurnPlayer(OTHER)).rejects.toBeInstanceOf(SessionNotFoundError)
    expect(sessionRows).toHaveLength(0)
    expect(playerRows).toHaveLength(0)
  })
})
