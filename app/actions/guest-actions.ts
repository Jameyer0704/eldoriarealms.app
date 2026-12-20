"use server"

import { randomUUID } from "node:crypto"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { AuthRequiredError, getAuthSession, requirePlayUser } from "@/lib/auth"
import { countGuestTurnsForUser, isGuestUserId } from "@/lib/billing/guest-turns"
import { hashGuestConsentIpFromHeaders } from "@/lib/auth/guest-legal"
import { ensureGuestUser, setGuestCookies } from "@/lib/auth/guest-session"
import { encodeGuestPlayTicket } from "@/lib/auth/guest-play-ticket"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"
import { eldoriaCheckoutLegalHash } from "@/lib/legal/eldoria-terms-snapshot"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"
import { db } from "@/lib/db/index"
import { guestConsentLog } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { postgresErrorCode } from "@/lib/security/postgres-error"
import { createGameWithEmptyPlayer } from "@/app/actions/game-actions"
import { parseDifficultyMode, type DifficultyMode } from "@/lib/game/difficulty"

export async function attestGuestPlay(input: {
  accepted: boolean
  pageUrl?: string
}): Promise<{ ok: true; guestUserId: string } | { ok: false; code: string }> {
  if (await getAuthSession()) {
    return { ok: false, code: "SIGNED_IN" }
  }
  if (!input.accepted) {
    return { ok: false, code: "CHECKBOX_REQUIRED" }
  }

  const headerList = await headers()
  const ipHash = hashGuestConsentIpFromHeaders(headerList)
  const userAgent = headerList.get("user-agent")
  const guestUserId = await ensureGuestUser()
  await setGuestCookies(guestUserId)

  try {
    await db.insert(guestConsentLog).values({
      id: randomUUID(),
      guestUserId,
      termsVersion: LEGAL_VERSIONS.terms,
      privacyVersion: LEGAL_VERSIONS.privacy,
      termsTextHash: eldoriaCheckoutLegalHash(),
      ipHash,
      userAgent: userAgent ?? null,
      pageUrl: input.pageUrl?.slice(0, 2000) ?? null,
      checkboxText: GUEST_LEGAL_CHECKBOX_TEXT,
    })
  } catch (err) {
    if (postgresErrorCode(err) !== "42P01") {
      logger.error("guest_consent_log_failed", { err: String(err) })
    }
  }

  revalidatePath("/")
  return { ok: true, guestUserId }
}

/** Attest + start solo play in one action so play cookies apply before createGame runs. */
export async function beginGuestSoloPlay(input: {
  accepted: boolean
  pageUrl?: string
  difficulty?: DifficultyMode | string
}): Promise<
  | { ok: true; sessionId: string; guestUserId: string; playTicket: string }
  | { ok: false; code: string }
> {
  const attest = await attestGuestPlay({
    accepted: input.accepted,
    pageUrl: input.pageUrl,
  })
  if (!attest.ok) return attest

  const mode = parseDifficultyMode(input.difficulty)
  try {
    const session = await createGameWithEmptyPlayer(
      "Eldoria",
      true,
      false,
      mode,
      "sunken-court",
      undefined,
      true,
      attest.guestUserId,
    )
    if (!("id" in session)) return { ok: false, code: session.code }
    const secret = process.env.BETTER_AUTH_SECRET?.trim()
    if (!secret) throw new Error("BETTER_AUTH_SECRET is required for guest play")
    const playTicket = encodeGuestPlayTicket(session.id, attest.guestUserId, secret)
    return { ok: true, sessionId: session.id, guestUserId: attest.guestUserId, playTicket }
  } catch (err) {
    if (err instanceof AuthRequiredError) {
      logger.error("guest_play_start_auth_required", { guestUserId: attest.guestUserId })
      return { ok: false, code: "AUTH_REQUIRED" }
    }
    throw err
  }
}

export async function readGuestTurnUsage(): Promise<number> {
  try {
    const { id } = await requirePlayUser()
    if (!(await isGuestUserId(id))) return 0
    return countGuestTurnsForUser(id)
  } catch {
    return 0
  }
}