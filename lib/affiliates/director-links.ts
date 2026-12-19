import "server-only"
import { and, eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { affiliateCampaignLinks, affiliates } from "@/lib/db/schema"
import { isAffiliateCode, randomEldCode } from "@/lib/affiliates/code"

export function directorReferralUrl(origin: string, code: string): string {
  const base = origin.replace(/\/$/, "")
  return `${base}/r/${code}`
}

async function codeTaken(code: string): Promise<boolean> {
  const lower = code.toLowerCase()
  const [aff] = await db.select({ id: affiliates.id }).from(affiliates).where(eq(affiliates.code, lower)).limit(1)
  if (aff) return true
  const [link] = await db
    .select({ id: affiliateCampaignLinks.id })
    .from(affiliateCampaignLinks)
    .where(eq(affiliateCampaignLinks.code, lower))
    .limit(1)
  return !!link
}

export async function ensureDirectorAffiliate(ownerUserId: string): Promise<{ affiliateId: string }> {
  const [existing] = await db.select().from(affiliates).where(eq(affiliates.userId, ownerUserId)).limit(1)
  if (existing) return { affiliateId: existing.id }

  let code = randomEldCode()
  for (let i = 0; i < 30; i++) {
    if (!(await codeTaken(code))) break
    code = randomEldCode()
  }

  const id = crypto.randomUUID()
  const now = new Date()
  await db.insert(affiliates).values({
    id,
    userId: ownerUserId,
    code,
    tier: "director",
    status: "active",
    commissionRateBps: 2500,
    termMonths: null,
    updatedAt: now,
  })
  return { affiliateId: id }
}

export async function createCampaignLink(input: {
  ownerUserId: string
  code: string
  label: string
  campaign?: string | null
}): Promise<{ ok: true; id: string; urlPath: string } | { ok: false; error: string }> {
  const code = input.code.trim().toLowerCase()
  const label = input.label.trim()
  if (!label) return { ok: false, error: "label_required" }
  if (!isAffiliateCode(code)) return { ok: false, error: "invalid_code" }
  if (await codeTaken(code)) return { ok: false, error: "code_taken" }

  const { affiliateId } = await ensureDirectorAffiliate(input.ownerUserId)
  const id = crypto.randomUUID()
  const now = new Date()
  try {
    await db.insert(affiliateCampaignLinks).values({
      id,
      affiliateId,
      code,
      label,
      campaign: input.campaign?.trim() || null,
      status: "active",
      createdByUserId: input.ownerUserId,
      updatedAt: now,
    })
  } catch {
    return { ok: false, error: "code_taken" }
  }
  return { ok: true, id, urlPath: `/r/${code}` }
}

export async function setCampaignLinkStatus(
  ownerUserId: string,
  linkId: string,
  status: "active" | "paused",
): Promise<{ ok: true } | { ok: false; error: string }> {
  const { affiliateId } = await ensureDirectorAffiliate(ownerUserId)
  const [link] = await db
    .select()
    .from(affiliateCampaignLinks)
    .where(and(eq(affiliateCampaignLinks.id, linkId), eq(affiliateCampaignLinks.affiliateId, affiliateId)))
    .limit(1)
  if (!link) return { ok: false, error: "not_found" }
  await db
    .update(affiliateCampaignLinks)
    .set({ status, updatedAt: new Date() })
    .where(eq(affiliateCampaignLinks.id, linkId))
  return { ok: true }
}

export async function resolveReferralCode(code: string): Promise<
  | { kind: "affiliate"; affiliateId: string; code: string; campaign: string | null }
  | { kind: "campaign"; affiliateId: string; linkId: string; code: string; campaign: string | null }
  | null
> {
  const lower = code.toLowerCase()
  const [affiliate] = await db
    .select()
    .from(affiliates)
    .where(and(eq(affiliates.code, lower), eq(affiliates.status, "active")))
    .limit(1)
  if (affiliate) {
    return { kind: "affiliate", affiliateId: affiliate.id, code: lower, campaign: null }
  }

  const [link] = await db
    .select()
    .from(affiliateCampaignLinks)
    .where(eq(affiliateCampaignLinks.code, lower))
    .limit(1)
  if (!link) return null
  if (link.status !== "active") return null
  return {
    kind: "campaign",
    affiliateId: link.affiliateId,
    linkId: link.id,
    code: lower,
    campaign: link.campaign,
  }
}