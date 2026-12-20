"use server"

import { assertSessionAccess, SessionNotFoundError } from "@/lib/auth/assert-session-access"
import { checkRateLimit } from "@/lib/security/rate-limit"
import { siteOriginFromEnv } from "@/lib/seo/default-origin"
import {
  createShareSnapshot,
  readActiveShareForTurn,
  revokeShareSnapshot,
  type ShareStoreError,
} from "@/components/share/share-store"
import { isSessionUuid, isShareId, sharePath } from "@/components/share/share-ids"

export type ShareActionError = ShareStoreError | "FORBIDDEN" | "RATE"

export type ShareMomentLink = {
  id: string
  path: string
  url: string
}

function ownerRole(role: string): boolean {
  return role === "owner" || role === "guest_owner"
}

function toLink(id: string): ShareMomentLink {
  const path = sharePath(id)
  return { id, path, url: `${siteOriginFromEnv()}${path}` }
}

async function requireOwner(sessionId: string): Promise<
  { ok: true; userId: string } | { ok: false; code: ShareActionError }
> {
  if (!isSessionUuid(sessionId)) return { ok: false, code: "INVALID" }
  try {
    const access = await assertSessionAccess(sessionId)
    if (!ownerRole(access.role)) return { ok: false, code: "FORBIDDEN" }
    return { ok: true, userId: access.userId }
  } catch (err) {
    if (err instanceof SessionNotFoundError) return { ok: false, code: "NOT_FOUND" }
    throw err
  }
}

export async function getShareMomentStatus(
  sessionId: string,
  turnId: string,
): Promise<{ ok: true; link: ShareMomentLink | null } | { ok: false; code: ShareActionError }> {
  const owner = await requireOwner(sessionId)
  if (!owner.ok) return owner
  if (!isSessionUuid(turnId)) return { ok: false, code: "INVALID" }
  const existing = await readActiveShareForTurn({
    sessionId,
    turnId,
    ownerUserId: owner.userId,
  })
  return { ok: true, link: existing ? toLink(existing.id) : null }
}

export async function publishShareMoment(
  sessionId: string,
  turnId: string,
): Promise<{ ok: true; link: ShareMomentLink } | { ok: false; code: ShareActionError }> {
  const owner = await requireOwner(sessionId)
  if (!owner.ok) return owner
  const rate = await checkRateLimit(`share-moment:${owner.userId}`, { limit: 12, windowSeconds: 60 })
  if (!rate.allowed) return { ok: false, code: "RATE" }

  const created = await createShareSnapshot({
    sessionId,
    turnId,
    ownerUserId: owner.userId,
  })
  if (!created.ok) return created
  return { ok: true, link: toLink(created.id) }
}

export async function revokeShareMoment(
  sessionId: string,
  shareId: string,
): Promise<{ ok: true } | { ok: false; code: ShareActionError }> {
  const owner = await requireOwner(sessionId)
  if (!owner.ok) return owner
  if (!isShareId(shareId)) return { ok: false, code: "INVALID" }
  const rate = await checkRateLimit(`share-moment-revoke:${owner.userId}`, {
    limit: 20,
    windowSeconds: 60,
  })
  if (!rate.allowed) return { ok: false, code: "RATE" }
  return revokeShareSnapshot({
    sessionId,
    shareId,
    ownerUserId: owner.userId,
  })
}
