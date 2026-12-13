import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { affiliates } from "@/lib/db/schema"
import { DEFAULT_COMMISSION_RATE_BPS, DEFAULT_TERM_MONTHS } from "@/lib/affiliates/constants"
import { isAffiliateCode, randomEldCode, slugAffiliateCodeFromName } from "@/lib/affiliates/code"

const ANONYMOUS_SUFFIX = "@anonymous.eldoria"
const PAYOUT_METHODS = new Set(["ach", "paypal", "wise"])

async function codeIsAvailable(code: string): Promise<boolean> {
  const [row] = await db.select({ id: affiliates.id }).from(affiliates).where(eq(affiliates.code, code)).limit(1)
  return !row
}

export async function generateAffiliateCode(displayName: string): Promise<string> {
  const slug = slugAffiliateCodeFromName(displayName)
  if (slug && isAffiliateCode(slug) && (await codeIsAvailable(slug))) return slug
  for (let attempt = 0; attempt < 30; attempt++) {
    const code = randomEldCode()
    if (await codeIsAvailable(code)) return code
  }
  throw new Error("affiliate_code_exhausted")
}

export async function submitAffiliateApplication(input: {
  userId: string
  email: string
  displayName: string
  acceptTerms: boolean
  payoutMethod?: string | null
  payoutHandle?: string | null
}): Promise<{ ok: true } | { ok: false; error: string; status: number }> {
  if (input.email.toLowerCase().endsWith(ANONYMOUS_SUFFIX)) {
    return { ok: false, error: "anonymous_not_allowed", status: 403 }
  }
  if (!input.acceptTerms) {
    return { ok: false, error: "terms_required", status: 422 }
  }

  const [existing] = await db.select({ id: affiliates.id }).from(affiliates).where(eq(affiliates.userId, input.userId)).limit(1)
  if (existing) return { ok: false, error: "already_applied", status: 409 }

  let payoutMethod: string | null = input.payoutMethod?.trim().toLowerCase() ?? null
  if (payoutMethod && !PAYOUT_METHODS.has(payoutMethod)) {
    return { ok: false, error: "invalid_payout_method", status: 422 }
  }
  const payoutHandle = input.payoutHandle?.trim() || null
  if (payoutMethod && !payoutHandle) {
    return { ok: false, error: "payout_handle_required", status: 422 }
  }
  if (!payoutMethod) payoutMethod = null

  const code = await generateAffiliateCode(input.displayName || "affiliate")
  const now = new Date()

  try {
    await db.insert(affiliates).values({
      userId: input.userId,
      code,
      tier: "standard",
      status: "pending",
      commissionRateBps: DEFAULT_COMMISSION_RATE_BPS,
      termMonths: DEFAULT_TERM_MONTHS,
      payoutMethod,
      payoutHandle,
      termsAcceptedAt: now,
      updatedAt: now,
    })
  } catch {
    return { ok: false, error: "already_applied", status: 409 }
  }

  return { ok: true }
}