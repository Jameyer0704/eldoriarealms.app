import { createHash } from "node:crypto"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"

/** Canonical Terms §2 Mature Mode paragraph for attestation SHA-256. */
export const MATURE_TERMS_SECTION2_SNAPSHOT = `Terms ${LEGAL_VERSIONS.terms} section 2 — Mature Mode is free and off by default for signed-in account holders 18+, never guests; explicit sexual content is text only; characters 21+; Content Policy applies.`

export function matureTermsAttestationHash(): string {
  return createHash("sha256").update(MATURE_TERMS_SECTION2_SNAPSHOT, "utf8").digest("hex")
}