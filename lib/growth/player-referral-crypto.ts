import "server-only"
import { createHmac, timingSafeEqual } from "node:crypto"

function inviteSignature(userId: string, pepper: string): string {
  return createHmac("sha256", pepper).update(`player-invite.v1.${userId}`).digest().subarray(0, 12).toString("base64url")
}

export function signPlayerInviteCode(userId: string, pepper: string): string {
  if (!userId || userId.length > 128) {
    throw new Error("invalid_user_id")
  }
  const body = Buffer.from(userId, "utf8").toString("base64url")
  const sig = inviteSignature(userId, pepper)
  return `pi_${body}~${sig}`
}

export function verifyPlayerInviteCode(code: string, pepper: string): string | null {
  try {
    if (!code.startsWith("pi_")) return null
    const rest = code.slice(3)
    const tilde = rest.indexOf("~")
    if (tilde < 0) return null
    const body = rest.slice(0, tilde)
    const sig = rest.slice(tilde + 1)
    if (!body || !sig || rest.indexOf("~", tilde + 1) >= 0) return null
    const userId = Buffer.from(body, "base64url").toString("utf8")
    if (!userId || userId.length > 128) return null
    const expected = inviteSignature(userId, pepper)
    const a = Buffer.from(sig, "utf8")
    const b = Buffer.from(expected, "utf8")
    if (a.length !== b.length) return null
    if (!timingSafeEqual(a, b)) return null
    return userId
  } catch {
    return null
  }
}