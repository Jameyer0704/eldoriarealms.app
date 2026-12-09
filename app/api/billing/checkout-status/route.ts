import { NextResponse } from "next/server"
import { getAuthSession } from "@/lib/auth"
import { checkAiQuota } from "@/lib/billing/quota"

export const dynamic = "force-dynamic"

/** Poll after embedded checkout until credits or tier change. */
export async function GET(req: Request) {
  const session = await getAuthSession()
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  const url = new URL(req.url)
  const baselineCredits = Number(url.searchParams.get("baselineCredits") ?? "0")
  const baselineTier = url.searchParams.get("baselineTier") ?? "free"

  const quota = await checkAiQuota(session.user.id, { failOpen: false })
  const ready =
    quota.tier !== baselineTier ||
    quota.credits > baselineCredits ||
    (baselineTier === "free" && quota.tier !== "free")

  return NextResponse.json({
    ready,
    tier: quota.tier,
    credits: quota.credits,
    used: quota.used,
    limit: quota.limit,
    window: quota.window,
  })
}