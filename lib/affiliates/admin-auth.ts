import "server-only"
import { getAuthSession } from "@/lib/auth"
import { isAdmin } from "@/lib/admin"

export async function authorizeAdminOrCron(
  req: Request,
): Promise<{ ok: true; adminUserId?: string } | { ok: false; status: number }> {
  const cronSecret = process.env.CRON_SECRET
  const authHeader = req.headers.get("authorization")
  if (cronSecret) {
    if (authHeader === `Bearer ${cronSecret}`) return { ok: true }
  } else if (authHeader?.startsWith("Bearer ")) {
    return { ok: false, status: 401 }
  }

  const session = await getAuthSession()
  if (!session?.user?.id) return { ok: false, status: 401 }
  if (!(await isAdmin())) return { ok: false, status: 403 }
  return { ok: true, adminUserId: session.user.id }
}

export async function requireAdminSession(): Promise<
  { ok: true; userId: string } | { ok: false; status: number }
> {
  const session = await getAuthSession()
  if (!session?.user?.id) return { ok: false, status: 401 }
  if (!(await isAdmin())) return { ok: false, status: 403 }
  return { ok: true, userId: session.user.id }
}