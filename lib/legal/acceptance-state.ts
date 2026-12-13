export type LegalAcceptanceStatus = "unavailable" | "current" | "required"

export function legalAcceptanceState(input: {
  columnAvailable: boolean
  termsVersion: string | null
  privacyVersion: string | null
  currentTerms: string
  currentPrivacy: string
}): LegalAcceptanceStatus {
  if (!input.columnAvailable) return "unavailable"
  if (!input.termsVersion || !input.privacyVersion) return "required"
  if (input.termsVersion !== input.currentTerms || input.privacyVersion !== input.currentPrivacy) {
    return "required"
  }
  return "current"
}