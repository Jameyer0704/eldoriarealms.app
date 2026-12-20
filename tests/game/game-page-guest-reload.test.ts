import { beforeEach, describe, expect, it, vi } from "vitest"
import { encodeGuestPlayTicket } from "@/lib/auth/guest-play-ticket"
import { GUEST_PLAY_COOKIE } from "@/lib/auth/guest-play-cookie"
import { GAME_SESSION_ACCESS_DENIED } from "@/lib/auth/game-session-access"

const SESSION_OWN = "11111111-1111-4111-8111-111111111111"
const SESSION_OTHER = "22222222-2222-4222-8222-222222222222"
const GUEST_ID = "guest-reload-user"
const SECRET = "test-guest-play-secret"

const cookieJar: Record<string, string> = {}
const requirePlayUser = vi.fn()
const getGameSession = vi.fn()
const getMyPlayer = vi.fn()
const getSessionPlayers = vi.fn()
const isGuest = vi.fn()
const readPlayStreakDays = vi.fn()
const notFound = vi.fn(() => {
  throw new Error("NEXT_NOT_FOUND")
})
const redirect = vi.fn((url: string) => {
  throw new Error(`NEXT_REDIRECT:${url}`)
})

vi.mock("next/headers", () => ({
  cookies: async () => ({
    get: (name: string) => (cookieJar[name] ? { name, value: cookieJar[name] } : undefined),
  }),
  headers: async () => new Headers(),
}))

vi.mock("next/navigation", () => ({
  notFound: () => notFound(),
  redirect: (url: string) => redirect(url),
}))

vi.mock("@/lib/auth", () => ({
  AuthRequiredError: class AuthRequiredError extends Error {
    constructor() {
      super("AUTH_REQUIRED")
      this.name = "AuthRequiredError"
    }
  },
  requirePlayUser: (...args: unknown[]) => requirePlayUser(...args),
  isGuest: (...args: unknown[]) => isGuest(...args),
}))

vi.mock("@/app/actions/game-actions", () => ({
  getGameSession: (...args: unknown[]) => getGameSession(...args),
  getMyPlayer: (...args: unknown[]) => getMyPlayer(...args),
  getSessionPlayers: (...args: unknown[]) => getSessionPlayers(...args),
}))

vi.mock("@/app/actions/milestone-actions", () => ({
  readPlayStreakDays: (...args: unknown[]) => readPlayStreakDays(...args),
}))

vi.mock("@/components/game-room", () => ({
  GameRoom: () => null,
}))

vi.mock("@/lib/game/explore/explore-scenes-pack", () => ({
  serializeExploreScenesPack: () => ({}),
}))

vi.mock("@/lib/billing/us-purchase", () => ({
  usPurchasesAllowedFromHeaders: () => false,
}))

import GamePage from "@/app/game/[sessionId]/page"

function ownSession() {
  return {
    id: SESSION_OWN,
    owner_user_id: GUEST_ID,
    status: "playing",
  }
}

function ownPlayer() {
  return {
    id: "player-1",
    session_id: SESSION_OWN,
    user_id: GUEST_ID,
    character_name: "Wren",
  }
}

async function renderGamePage(sessionId: string) {
  return GamePage({
    params: Promise.resolve({ sessionId }),
    searchParams: Promise.resolve({}),
  })
}

describe("game page guest reload", () => {
  beforeEach(() => {
    process.env.BETTER_AUTH_SECRET = SECRET
    for (const key of Object.keys(cookieJar)) delete cookieJar[key]
    cookieJar[GUEST_PLAY_COOKIE] = encodeGuestPlayTicket(SESSION_OWN, GUEST_ID, SECRET)
    requirePlayUser.mockReset()
    getGameSession.mockReset()
    getMyPlayer.mockReset()
    getSessionPlayers.mockReset()
    isGuest.mockReset()
    readPlayStreakDays.mockReset()
    notFound.mockClear()
    redirect.mockClear()
    requirePlayUser.mockImplementation(async (opts?: { attestedGuestUserId?: string }) => ({
      id: opts?.attestedGuestUserId?.trim() || GUEST_ID,
    }))
    isGuest.mockResolvedValue(true)
    readPlayStreakDays.mockResolvedValue(0)
  })

  it("reloads the guest's own session with the play cookie", async () => {
    getGameSession.mockResolvedValue(ownSession())
    getMyPlayer.mockResolvedValue(ownPlayer())
    getSessionPlayers.mockResolvedValue([ownPlayer()])

    const tree = await renderGamePage(SESSION_OWN)

    expect(tree).toBeTruthy()
    expect(requirePlayUser).toHaveBeenCalledWith({ attestedGuestUserId: GUEST_ID })
    expect(getGameSession).toHaveBeenCalledWith(SESSION_OWN, GUEST_ID)
    expect(notFound).not.toHaveBeenCalled()
    expect(redirect).not.toHaveBeenCalled()
  })

  it("returns not found for another person's session without throwing", async () => {
    getGameSession.mockRejectedValue(new Error(GAME_SESSION_ACCESS_DENIED))

    await expect(renderGamePage(SESSION_OTHER)).rejects.toThrow("NEXT_NOT_FOUND")

    expect(requirePlayUser).toHaveBeenCalled()
    expect(getGameSession).toHaveBeenCalledWith(SESSION_OTHER, GUEST_ID)
    expect(notFound).toHaveBeenCalled()
    expect(getMyPlayer).not.toHaveBeenCalled()
  })

  it("still surfaces unexpected session load failures", async () => {
    getGameSession.mockRejectedValue(new Error("database unavailable"))

    await expect(renderGamePage(SESSION_OWN)).rejects.toThrow("database unavailable")
    expect(notFound).not.toHaveBeenCalled()
  })
})
