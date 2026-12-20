export const LEGAL_EFFECTIVE_DATE = "December 19, 2026"

export const LEGAL_VERSIONS = {
  terms: "2026-12-19-v0.4",
  privacy: "2026-12-19-v0.2",
  contentPolicy: "2026-12-19-v0.2",
  cookies: "2026-12-14-v0.2",
} as const

export type LegalDoc = keyof typeof LEGAL_VERSIONS