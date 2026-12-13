import "server-only"

import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"
import { logger } from "@/lib/logger"
import { postgresErrorCode } from "@/lib/security/postgres-error"
import { legalAcceptanceState, type LegalAcceptanceStatus } from "./acceptance-state"
import { LEGAL_VERSIONS } from "./versions"

export async function getUserLegalAcceptanceStatus(userId: string): Promise<LegalAcceptanceStatus> {
  try {
    const [row] = await db
      .select({
        termsVersion: user.termsVersion,
        privacyVersion: user.privacyVersion,
      })
      .from(user)
      .where(eq(user.id, userId))

    return legalAcceptanceState({
      columnAvailable: true,
      termsVersion: row?.termsVersion ?? null,
      privacyVersion: row?.privacyVersion ?? null,
      currentTerms: LEGAL_VERSIONS.terms,
      currentPrivacy: LEGAL_VERSIONS.privacy,
    })
  } catch (err) {
    if (postgresErrorCode(err) === "42703") {
      logger.info("legal_acceptance_column_missing")
      return "unavailable"
    }
    logger.error("legal_acceptance_read_failed", { err: String(err) })
    return "unavailable"
  }
}