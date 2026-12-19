import { createHash } from "node:crypto"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"

/**
 * Canonical Content Policy text for attestation SHA-256 (version keyed).
 * Update when /content-policy substantive copy changes.
 */
export const MATURE_CONTENT_POLICY_ATTESTATION_SNAPSHOT = `Content Policy ${LEGAL_VERSIONS.contentPolicy} for Eldoria: Living Realms. Mature Mode for signed-in adults 18+. Explicit sexual content is text only. Prohibited: under-21 sexual content, non-consent, real people, bestiality, incest. Moderation and 5-year opt-in records.`

export function matureContentPolicyAttestationHash(): string {
  return createHash("sha256").update(MATURE_CONTENT_POLICY_ATTESTATION_SNAPSHOT, "utf8").digest("hex")
}