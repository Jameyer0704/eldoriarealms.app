import "server-only"

import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { gameSessions } from "@/lib/db/schema"
import { isAdultUserId, isGuest } from "@/lib/auth"
import { readMatureOptIn } from "@/lib/mature/mature-opt-in"
import type { SteamyImageEligibilityInput } from "@/lib/ai/mature-images"

export async function steamyImageEligibilityForUser(
  userId: string,
  sessionId?: string | null,
): Promise<SteamyImageEligibilityInput> {
  const [guest, adult, optIn] = await Promise.all([
    isGuest(),
    isAdultUserId(userId),
    readMatureOptIn(userId),
  ])
  let sessionContentMode: string | null = null
  if (sessionId) {
    const [row] = await db
      .select({ content_mode: gameSessions.content_mode })
      .from(gameSessions)
      .where(eq(gameSessions.id, sessionId))
    sessionContentMode = row?.content_mode ?? null
  }
  return {
    isGuest: guest,
    isAdult: adult,
    accountMatureOptIn: optIn.enabled,
    hasRecordedMatureAttestation: optIn.attestedAt != null,
    sessionContentMode,
  }
}