import {
  guestPlayTicketRemainingSec,
  verifyGuestPlayTicket,
} from "@/lib/auth/guest-play-ticket"

export const GUEST_PLAY_COOKIE = "eldoria_guest_play"
export const GUEST_PLAY_COOKIE_MAX_AGE_SEC = 10 * 60

export function guestPlayCookiePath(sessionId: string): string {
  return `/game/${sessionId}`
}

export function guestPlayCookieOptions(
  sessionId: string,
  maxAgeSec: number,
): {
  httpOnly: true
  secure: true
  sameSite: "lax"
  path: string
  maxAge: number
} {
  return {
    httpOnly: true,
    secure: true,
    sameSite: "lax",
    path: guestPlayCookiePath(sessionId),
    maxAge: Math.max(1, Math.min(GUEST_PLAY_COOKIE_MAX_AGE_SEC, maxAgeSec)),
  }
}

export function guestPlayCookieFromTicket(
  ticket: string | undefined,
  sessionId: string,
  secret: string,
  nowMs: number = Date.now(),
): { guestUserId: string; value: string; options: ReturnType<typeof guestPlayCookieOptions> } | null {
  const guestUserId = verifyGuestPlayTicket(ticket, sessionId, secret, nowMs)
  if (!guestUserId || !ticket) return null
  const remaining = guestPlayTicketRemainingSec(ticket, sessionId, secret, nowMs)
  if (!remaining) return null
  return {
    guestUserId,
    value: ticket,
    options: guestPlayCookieOptions(sessionId, remaining),
  }
}
