import { beforeEach, describe, expect, it, vi } from "vitest"

const requirePlayUser = vi.fn()

vi.mock("@/lib/auth", () => ({
  AuthRequiredError: class AuthRequiredError extends Error {
    constructor() {
      super("AUTH_REQUIRED")
      this.name = "AuthRequiredError"
    }
  },
  requirePlayUser: (...args: unknown[]) => requirePlayUser(...args),
}))

const selectQueue: unknown[][] = []

function makeChain() {
  const pull = () => Promise.resolve(selectQueue.shift() ?? [])
  const chain = {
    from: () => chain,
    where: () => chain,
    limit: () => pull(),
  }
  return chain
}

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => makeChain(),
  },
}))

vi.mock("@/lib/auth/guest-session", () => ({
  isGuestEmail: (email: string | null | undefined) =>
    typeof email === "string" && email.endsWith("@anonymous.eldoria"),
}))

import { AuthRequiredError } from "@/lib/auth"
import {
  SESSION_NOT_FOUND,
  SessionNotFoundError,
  assertSessionAccess,
  sessionAccessRole,
} from "@/lib/auth/assert-session-access"

const SESSION = "11111111-1111-4111-8111-111111111111"
const OWNER = "owner-user"
const SEAT = "seat-user"
const GUEST = "guest-user"
const STRANGER = "stranger-user"

describe("sessionAccessRole", () => {
  it("allows the session owner", () => {
    expect(
      sessionAccessRole({
        userId: OWNER,
        ownerUserId: OWNER,
        hasSeat: false,
        callerIsGuest: false,
      }),
    ).toBe("owner")
  })

  it("allows a seated multiplayer member", () => {
    expect(
      sessionAccessRole({
        userId: SEAT,
        ownerUserId: OWNER,
        hasSeat: true,
        callerIsGuest: false,
      }),
    ).toBe("seat")
  })

  it("allows the guest whose verified identity owns the session", () => {
    expect(
      sessionAccessRole({
        userId: GUEST,
        ownerUserId: GUEST,
        hasSeat: true,
        callerIsGuest: true,
      }),
    ).toBe("guest_owner")
  })

  it("rejects a stranger", () => {
    expect(
      sessionAccessRole({
        userId: STRANGER,
        ownerUserId: OWNER,
        hasSeat: false,
        callerIsGuest: false,
      }),
    ).toBeNull()
  })

  it("rejects an anonymous caller", () => {
    expect(
      sessionAccessRole({
        userId: null,
        ownerUserId: OWNER,
        hasSeat: false,
        callerIsGuest: false,
      }),
    ).toBeNull()
  })
})

describe("assertSessionAccess", () => {
  beforeEach(() => {
    selectQueue.length = 0
    requirePlayUser.mockReset()
  })

  it("returns owner for the session owner", async () => {
    requirePlayUser.mockResolvedValue({ id: OWNER })
    selectQueue.push([{ id: SESSION, owner_user_id: OWNER }])
    selectQueue.push([{ email: "owner@example.com" }])
    await expect(assertSessionAccess(SESSION)).resolves.toEqual({ userId: OWNER, role: "owner" })
  })

  it("returns seat for a seated multiplayer member", async () => {
    requirePlayUser.mockResolvedValue({ id: SEAT })
    selectQueue.push([{ id: SESSION, owner_user_id: OWNER }])
    selectQueue.push([{ email: "seat@example.com" }])
    selectQueue.push([{ id: "player-1" }])
    await expect(assertSessionAccess(SESSION)).resolves.toEqual({ userId: SEAT, role: "seat" })
  })

  it("returns guest_owner when the verified guest owns the session", async () => {
    requirePlayUser.mockResolvedValue({ id: GUEST })
    selectQueue.push([{ id: SESSION, owner_user_id: GUEST }])
    selectQueue.push([{ email: `${GUEST}@anonymous.eldoria` }])
    await expect(assertSessionAccess(SESSION)).resolves.toEqual({
      userId: GUEST,
      role: "guest_owner",
    })
  })

  it("returns not-found for a stranger and leaks no session data", async () => {
    requirePlayUser.mockResolvedValue({ id: STRANGER })
    selectQueue.push([{ id: SESSION, owner_user_id: OWNER }])
    selectQueue.push([{ email: "stranger@example.com" }])
    selectQueue.push([])
    await expect(assertSessionAccess(SESSION)).rejects.toMatchObject({
      name: "SessionNotFoundError",
      message: SESSION_NOT_FOUND,
    })
  })

  it("returns not-found for an anonymous caller", async () => {
    requirePlayUser.mockRejectedValue(new AuthRequiredError())
    await expect(assertSessionAccess(SESSION)).rejects.toBeInstanceOf(SessionNotFoundError)
    expect(selectQueue).toEqual([])
  })
})
