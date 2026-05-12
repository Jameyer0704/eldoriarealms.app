import "server-only"

import { cookies } from "next/headers"
import { sql } from "@/lib/db"

export type CurrentUser = {
  id: string
  email?: string
  source: "neon-auth" | "legacy"
}

export class AuthRequiredError extends Error {
  constructor(message = "Authentication is required") {
    super(message)
    this.name = "AuthRequiredError"
  }
}

export class ForbiddenError extends Error {
  constructor(message = "You do not have access to this resource") {
    super(message)
    this.name = "ForbiddenError"
  }
}

export async function getCurrentUser(): Promise<CurrentUser | null> {
  const cookieStore = await cookies()
  const neonUserId =
    cookieStore.get("neon_auth_user_id")?.value ||
    cookieStore.get("neon-user-id")?.value ||
    cookieStore.get("auth_user_id")?.value

  if (!neonUserId) {
    return null
  }

  return {
    id: neonUserId,
    email: cookieStore.get("neon_auth_user_email")?.value,
    source: cookieStore.has("neon_auth_user_id") ? "neon-auth" : "legacy",
  }
}

export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser()

  if (!user) {
    throw new AuthRequiredError()
  }

  return user
}

export async function requireSessionAccess(sessionId: string, userId?: string): Promise<void> {
  const user = userId ? { id: userId } : await requireUser()
  const [access] = await sql`
    SELECT 1
    FROM game_sessions gs
    LEFT JOIN players p ON p.session_id = gs.id
    WHERE gs.id = ${sessionId}
      AND (gs.owner_user_id = ${user.id} OR p.user_id = ${user.id})
    LIMIT 1
  `

  if (!access) {
    throw new ForbiddenError()
  }
}

