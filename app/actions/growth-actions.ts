"use server"

import { getAuthSession } from "@/lib/auth"
import { affiliatePepper } from "@/lib/affiliates/pepper"
import { isAnonymousEmail } from "@/lib/billing/party-quota"
import { signPlayerInviteCode } from "@/lib/growth/player-referral-crypto"

export async function getMyPlayerInvite(): Promise<{ code: string } | null> {
  const session = await getAuthSession()
  if (!session?.user?.id || !session.user.email) return null
  if (isAnonymousEmail(session.user.email)) return null
  return { code: signPlayerInviteCode(session.user.id, affiliatePepper()) }
}