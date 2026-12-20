import "server-only"

import { ownerOrSessionMature } from "@/components/share/share-eligibility"
import { sessionEverMature } from "@/components/share/session-ever-mature"
import { isGuestUserId } from "@/lib/billing/guest-turns"

/**
 * Whether the #204 "Share this moment" publish control may be shown on the game board.
 * Shown only to the signed-in session owner, and only when the session itself is not
 * Mature now or ever. Per-turn eligibility is still enforced unchanged by
 * publishShareMoment -> publicShareAllowed. Fails closed.
 */
export async function canShowSharePublishControl(input: {
  sessionId: string
  playUserId: string
  ownerUserId: string | null | undefined
  guest: boolean
  contentMode: string | null | undefined
}): Promise<boolean> {
  try {
    if (input.guest) return false
    if (!input.playUserId || !input.ownerUserId) return false
    if (input.ownerUserId !== input.playUserId) return false
    if (input.contentMode !== "standard") return false
    if (await isGuestUserId(input.playUserId)) return false
    if (await sessionEverMature(input.sessionId)) return false
    if (await ownerOrSessionMature(input.sessionId)) return false
    return true
  } catch {
    return false
  }
}
