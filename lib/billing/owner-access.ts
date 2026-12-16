import "server-only"
import { eq } from "drizzle-orm"
import { db } from "@/lib/db/index"
import { user } from "@/lib/db/schema"

// Owner override: accounts whose VERIFIED email is listed in the server-only
// OWNER_EMAILS env var (comma-separated) always get the top "max" tier,
// with no Stripe charge and no expiry. The list never reaches the client.

export function ownerEmailSet(env: Record<string, string | undefined> = process.env): Set<string> {
  return new Set(
    (env.OWNER_EMAILS ?? "")
      .split(",")
      .map((e) => e.trim().toLowerCase())
      .filter(Boolean),
  )
}

export function isOwnerEmail(
  email: string | null | undefined,
  emailVerified: boolean | null | undefined,
  env: Record<string, string | undefined> = process.env,
): boolean {
  if (!email || emailVerified !== true) return false
  return ownerEmailSet(env).has(email.trim().toLowerCase())
}

export async function isOwnerUser(userId: string | null | undefined): Promise<boolean> {
  if (!userId || ownerEmailSet().size === 0) return false
  try {
    const [row] = await db
      .select({ email: user.email, emailVerified: user.emailVerified })
      .from(user)
      .where(eq(user.id, userId))
    return isOwnerEmail(row?.email, row?.emailVerified)
  } catch {
    return false
  }
}
