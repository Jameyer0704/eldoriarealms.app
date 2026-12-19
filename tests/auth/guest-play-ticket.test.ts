import { describe, expect, it } from "vitest"
import { encodeGuestPlayTicket, verifyGuestPlayTicket } from "@/lib/auth/guest-play-ticket"

const SECRET = "test-secret-for-guest-play-ticket"
const SESSION = "b8c117c1-1fe4-47ed-9701-4d06d8c9d159"
const GUEST = "89fffe2a-9f98-42df-abd6-3aae90646a2c"

describe("guest play ticket", () => {
  it("round-trips a session-bound guest id for first /game load", () => {
    const token = encodeGuestPlayTicket(SESSION, GUEST, SECRET, 1_000_000)
    expect(verifyGuestPlayTicket(token, SESSION, SECRET, 1_000_000)).toBe(GUEST)
    expect(verifyGuestPlayTicket(token, "other-session", SECRET, 1_000_000)).toBeNull()
  })

  it("expires after the window", () => {
    const token = encodeGuestPlayTicket(SESSION, GUEST, SECRET, 0)
    expect(verifyGuestPlayTicket(token, SESSION, SECRET, 11 * 60 * 1000)).toBeNull()
  })
})