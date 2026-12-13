import { CAMPAIGN_RE, CODE_RE } from "@/lib/affiliates/constants"

export function isAffiliateCode(code: string): boolean {
  return CODE_RE.test(code.toLowerCase())
}

export function sanitizeCampaign(raw: string | null | undefined): string | null {
  if (!raw) return null
  const v = raw.trim().toLowerCase()
  if (!v) return null
  return CAMPAIGN_RE.test(v) ? v : null
}

export function slugAffiliateCodeFromName(name: string): string {
  const slug = name
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 31)
  return slug
}

const LOWER = "abcdefghijklmnopqrstuvwxyz"

export function randomEldCode(): string {
  let suffix = ""
  for (let i = 0; i < 6; i++) {
    suffix += LOWER[Math.floor(Math.random() * LOWER.length)]
  }
  return `eld${suffix}`
}