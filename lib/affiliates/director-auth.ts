import "server-only"
import { getAuthSession } from "@/lib/auth"
import { isOwnerUser } from "@/lib/billing/owner-access"

export async function requireOwnerSession(): Promise<
  { ok: true; userId: string } | { ok: false; status: 401 | 403 }
> {
  const session = await getAuthSession()
  if (!session?.user?.id) return { ok: false, status: 401 }
  if (!(await isOwnerUser(session.user.id))) return { ok: false, status: 403 }
  return { ok: true, userId: session.user.id }
}