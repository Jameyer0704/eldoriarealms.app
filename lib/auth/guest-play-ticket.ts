import "server-only"

import { createHmac, timingSafeEqual } from "node:crypto"

const MAX_AGE_MS = 10 * 60 * 1000

function payload(sessionId: string, guestUserId: string, expMs: number): string {
  return `${sessionId}:${guestUserId}:${expMs}`
}

function sign(body: string, secret: string): string {
  return createHmac("sha256", secret).update(body, "utf8").digest("base64url")
}

export function encodeGuestPlayTicket(
  sessionId: string,
  guestUserId: string,
  secret: string,
  nowMs: number = Date.now(),
): string {
  const exp = nowMs + MAX_AGE_MS
  const body = payload(sessionId, guestUserId, exp)
  return `${body}.${sign(body, secret)}`
}

export function verifyGuestPlayTicket(
  raw: string | undefined,
  sessionId: string,
  secret: string,
  nowMs: number = Date.now(),
): string | null {
  if (!raw?.trim() || !secret.trim()) return null
  const dot = raw.indexOf(".")
  if (dot <= 0) return null
  const body = raw.slice(0, dot)
  const sig = raw.slice(dot + 1)
  const expected = sign(body, secret)
  const a = Buffer.from(sig)
  const b = Buffer.from(expected)
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null

  const first = body.indexOf(":")
  const second = body.indexOf(":", first + 1)
  if (first <= 0 || second <= first) return null
  const ticketSession = body.slice(0, first)
  const guestUserId = body.slice(first + 1, second)
  const exp = Number(body.slice(second + 1))
  if (ticketSession !== sessionId || !guestUserId || !Number.isFinite(exp) || nowMs > exp) return null
  return guestUserId
}

/** Session id embedded in a ticket body. Callers must still verify the HMAC. */
export function peekGuestPlayTicketSessionId(raw: string | undefined): string | null {
  if (!raw?.trim()) return null
  const dot = raw.indexOf(".")
  if (dot <= 0) return null
  const body = raw.slice(0, dot)
  const first = body.indexOf(":")
  if (first <= 0) return null
  return body.slice(0, first) || null
}

export function guestPlayTicketRemainingSec(
  raw: string | undefined,
  sessionId: string,
  secret: string,
  nowMs: number = Date.now(),
): number | null {
  if (!verifyGuestPlayTicket(raw, sessionId, secret, nowMs) || !raw) return null
  const dot = raw.indexOf(".")
  const body = raw.slice(0, dot)
  const second = body.indexOf(":", body.indexOf(":") + 1)
  const exp = Number(body.slice(second + 1))
  if (!Number.isFinite(exp)) return null
  return Math.max(1, Math.ceil((exp - nowMs) / 1000))
}

export function verifyGuestPlayCookieTicket(
  raw: string | undefined,
  secret: string,
  nowMs: number = Date.now(),
): { sessionId: string; guestUserId: string } | null {
  const sessionId = peekGuestPlayTicketSessionId(raw)
  if (!sessionId) return null
  const guestUserId = verifyGuestPlayTicket(raw, sessionId, secret, nowMs)
  if (!guestUserId) return null
  return { sessionId, guestUserId }
}