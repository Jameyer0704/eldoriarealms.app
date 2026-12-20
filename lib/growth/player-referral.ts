import "server-only"

import { cookies } from "next/headers"
import { and, count, eq, gte } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { billingEvents, user } from "@/lib/db/schema"
import { affiliatePepper } from "@/lib/affiliates/pepper"
import { isAnonymousEmail } from "@/lib/billing/party-quota"
import { grantCredits } from "@/lib/billing/quota"
import { monthStartUtc } from "@/lib/billing/plans"
import {
  PLAYER_INVITE_COOKIE,
  decidePlayerReferralGrant,
  pendingBillingEventId,
  pendingBillingEventType,
  referrerIdFromType,
  rewardBillingEventType,
  rewardedBillingEventId,
} from "@/lib/growth/player-referral-math"
import { verifyPlayerInviteCode } from "@/lib/growth/player-referral-crypto"

function inviteCookieOptions(maxAge: number) {
  return {
    httpOnly: true,
    sameSite: "lax" as const,
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge,
  }
}

export async function rememberPlayerInvite(input: { userId: string; email: string }): Promise<void> {
  const cookieStore = await cookies()
  const raw = cookieStore.get(PLAYER_INVITE_COOKIE)?.value
  cookieStore.set(PLAYER_INVITE_COOKIE, "", inviteCookieOptions(0))
  if (!raw) return

  const pepper = affiliatePepper()
  const referrerId = verifyPlayerInviteCode(raw, pepper)
  if (!referrerId) return
  if (referrerId === input.userId) return

  const [referrer] = await db.select({ email: user.email }).from(user).where(eq(user.id, referrerId)).limit(1)
  if (!referrer?.email) return

  const selfCheck = decidePlayerReferralGrant({
    referrerId,
    referredId: input.userId,
    referrerEmail: referrer.email,
    referredEmail: input.email,
    rewardedThisMonth: 0,
    alreadyRewarded: false,
  })
  if (selfCheck.reason === "self") return

  await db
    .insert(billingEvents)
    .values({
      id: pendingBillingEventId(input.userId),
      type: pendingBillingEventType(referrerId),
      processor: "eldoria",
    })
    .onConflictDoNothing()
}

/** Reward row id: `player-invite-rewarded:${referredUserId}` via `rewardedBillingEventId`. */
export async function maybeGrantPlayerReferralOnFirstTurn(actorUserId: string): Promise<void> {
  const pendingId = pendingBillingEventId(actorUserId)
  const [pending] = await db.select().from(billingEvents).where(eq(billingEvents.id, pendingId)).limit(1)
  if (!pending) return

  const referrerId = referrerIdFromType(pending.type)
  if (!referrerId) {
    await db.delete(billingEvents).where(eq(billingEvents.id, pendingId))
    return
  }

  const [actor] = await db.select({ email: user.email }).from(user).where(eq(user.id, actorUserId)).limit(1)
  const [referrer] = await db.select({ email: user.email }).from(user).where(eq(user.id, referrerId)).limit(1)
  if (!actor?.email || !referrer?.email || isAnonymousEmail(actor.email)) {
    await db.delete(billingEvents).where(eq(billingEvents.id, pendingId))
    return
  }

  await db.transaction(async (tx) => {
    await tx.select().from(user).where(eq(user.id, referrerId)).for("update")

    const [countRow] = await tx
      .select({ n: count() })
      .from(billingEvents)
      .where(
        and(
          eq(billingEvents.type, rewardBillingEventType(referrerId)),
          gte(billingEvents.processed_at, monthStartUtc()),
        ),
      )

    const rewardedThisMonth = Number(countRow?.n ?? 0)
    const rewardedId = rewardedBillingEventId(actorUserId)
    const [existingRewarded] = await tx
      .select({ id: billingEvents.id })
      .from(billingEvents)
      .where(eq(billingEvents.id, rewardedId))
      .limit(1)
    const alreadyRewarded = Boolean(existingRewarded)

    const decision = decidePlayerReferralGrant({
      referrerId,
      referredId: actorUserId,
      referrerEmail: referrer.email!,
      referredEmail: actor.email!,
      rewardedThisMonth,
      alreadyRewarded,
    })

    if (decision.reason === "self") {
      await tx.delete(billingEvents).where(eq(billingEvents.id, pendingId))
      return
    }

    const inserted = await tx
      .insert(billingEvents)
      .values({
        id: rewardedId,
        type: rewardBillingEventType(referrerId),
        processor: "eldoria",
      })
      .onConflictDoNothing()
      .returning({ id: billingEvents.id })

    if (inserted.length === 0) {
      await tx.delete(billingEvents).where(eq(billingEvents.id, pendingId))
      return
    }

    if (decision.reason === "granted") {
      // Same transaction as the referrer row lock. grantCredits on the pool
      // would wait on that lock and deadlock the first-turn request.
      await grantCredits(referrerId, decision.grantTurns, tx)
      await grantCredits(actorUserId, decision.grantTurns, tx)
    }

    await tx.delete(billingEvents).where(eq(billingEvents.id, pendingId))
  })
}