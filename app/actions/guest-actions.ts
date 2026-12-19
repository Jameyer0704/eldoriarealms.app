"use server"

import { randomUUID } from "node:crypto"
import { headers } from "next/headers"
import { revalidatePath } from "next/cache"
import { getAuthSession, requirePlayUser } from "@/lib/auth"
import { countGuestTurnsForUser, isGuestUserId } from "@/lib/billing/guest-turns"
import { hashGuestConsentIpFromHeaders } from "@/lib/auth/guest-legal"
import { ensureGuestUser, setGuestCookies } from "@/lib/auth/guest-session"
import { GUEST_LEGAL_CHECKBOX_TEXT } from "@/lib/legal/guest-consent-copy"
import { eldoriaCheckoutLegalHash } from "@/lib/legal/eldoria-terms-snapshot"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"
import { db } from "@/lib/db/index"
import { guestConsentLog } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { postgresErrorCode } from "@/lib/security/postgres-error"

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

export async function readGuestTurnUsage(): Promise<number> {
  try {
    const { id } = await requirePlayUser()
    if (!(await isGuestUserId(id))) return 0
    return countGuestTurnsForUser(id)
  } catch {
    return 0
  }
}