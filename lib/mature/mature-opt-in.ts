import "server-only"

import { eq } from "drizzle-orm"
import { headers } from "next/headers"
import { db } from "@/lib/db/index"
import { explicitAttestationAudit, user } from "@/lib/db/schema"
import { isAtLeastAge, MATURE_MIN_AGE } from "@/lib/ai/content-mode"
import { isGuest } from "@/lib/auth"
import { MATURE_ATTESTATION_CHECKBOX_TEXT } from "@/lib/mature/attestation-copy"
import { matureContentPolicyAttestationHash } from "@/lib/mature/content-policy-snapshot"
import { hashConsentIpFromHeaders } from "@/lib/mature/consent-ip"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"
import { ELDORIA_TERMS_VERSION } from "@/lib/legal/eldoria-meta"
import { matureTermsAttestationHash } from "@/lib/mature/terms-attestation-snapshot"

export type MatureOptInState = {
  enabled: boolean
  attestedAt: Date | null
}

export async function readMatureOptIn(userId: string): Promise<MatureOptInState> {
  const [row] = await db
    .select({ matureOptIn: user.matureOptIn, matureAttestedAt: user.matureAttestedAt })
    .from(user)
    .where(eq(user.id, userId))
  return {
    enabled: row?.matureOptIn ?? false,
    attestedAt: row?.matureAttestedAt ?? null,
  }
}

async function assertAdultAccount(userId: string): Promise<
  | { ok: true; dateOfBirth: Date }
  | { ok: false; code: "GUEST" | "AGE" | "DOB_MISSING" }
> {
  if (await isGuest()) return { ok: false, code: "GUEST" }
  const [row] = await db
    .select({ dateOfBirth: user.dateOfBirth })
    .from(user)
    .where(eq(user.id, userId))
  if (!row?.dateOfBirth) return { ok: false, code: "DOB_MISSING" }
  if (!isAtLeastAge(row.dateOfBirth, MATURE_MIN_AGE)) return { ok: false, code: "AGE" }
  return { ok: true, dateOfBirth: row.dateOfBirth }
}

export async function writeMatureOptIn(
  userId: string,
  enabled: boolean,
  input?: { attestationAccepted?: boolean },
): Promise<{ ok: true; enabled: boolean } | { ok: false; code: string }> {
  if (!enabled) {
    await db
      .update(user)
      .set({ matureOptIn: false, updatedAt: new Date() })
      .where(eq(user.id, userId))
    return { ok: true, enabled: false }
  }

  if (input?.attestationAccepted !== true) {
    return { ok: false, code: "ATTESTATION_REQUIRED" }
  }

  const gate = await assertAdultAccount(userId)
  if (!gate.ok) return { ok: false, code: gate.code }

  const headerList = await headers()
  const ipHash = hashConsentIpFromHeaders(headerList)
  const userAgent = headerList.get("user-agent")
  const now = new Date()

  await db.insert(explicitAttestationAudit).values({
    id: crypto.randomUUID(),
    userId,
    acceptedAt: now,
    termsVersion: ELDORIA_TERMS_VERSION,
    termsTextHash: matureTermsAttestationHash(),
    contentPolicyVersion: LEGAL_VERSIONS.contentPolicy,
    contentPolicyTextHash: matureContentPolicyAttestationHash(),
    ipHash,
    userAgent,
    checkboxText: MATURE_ATTESTATION_CHECKBOX_TEXT,
    dobConfirmedAdult: true,
  })

  await db
    .update(user)
    .set({ matureOptIn: true, matureAttestedAt: now, updatedAt: now })
    .where(eq(user.id, userId))

  return { ok: true, enabled: true }
}