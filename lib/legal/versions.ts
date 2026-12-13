export const LEGAL_EFFECTIVE_DATE = "December 13, 2026"

export const LEGAL_VERSIONS = {
  terms: "2026-12-13",
  privacy: "2026-12-13",
  cookies: "2026-12-13",
} as const

export type LegalDoc = keyof typeof LEGAL_VERSIONS