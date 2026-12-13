import Link from "next/link"
import { redirect } from "next/navigation"
import { desc, eq } from "drizzle-orm"
import { getAuthSession } from "@/lib/auth"
import { isAdmin } from "@/lib/admin"
import { db } from "@/lib/db/index"
import { gameEvents } from "@/lib/db/schema"
import { parseModerationReport } from "@/lib/game/party-gate"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export const dynamic = "force-dynamic"
export const metadata = { title: "Reports — Admin" }

export default async function AdminReportsPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect("/login")
  if (!(await isAdmin())) redirect("/")

  const rows = await db
    .select()
    .from(gameEvents)
    .where(eq(gameEvents.event_type, "moderation_report"))
    .orderBy(desc(gameEvents.created_at))
    .limit(50)

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground overflow-x-hidden">
      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6 min-w-0">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
            <Link href="/admin">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Admin
            </Link>
          </Button>
        </div>

        <div>
          <h1 className="font-display text-2xl font-bold text-gilt">Player reports</h1>
          <p className="text-sm text-muted-foreground mt-1">Latest moderation reports from game tables.</p>
        </div>

        <ul className="space-y-3">
          {rows.length === 0 && (
            <li className="panel-ornate p-4 text-sm text-muted-foreground">No reports yet.</li>
          )}
          {rows.map((row) => {
            const parsed = parseModerationReport(row.message)
            return (
              <li key={row.id} className="panel-ornate p-4 min-w-0 space-y-2">
                {!parsed ? (
                  <p className="text-sm">Unreadable report</p>
                ) : (
                  <>
                    <p className="text-sm font-medium capitalize">{parsed.reason}</p>
                    <p className="text-xs text-muted-foreground break-all">
                      Target: {parsed.target === "room" ? "room" : parsed.targetPlayerId}
                    </p>
                    {parsed.note ? (
                      <p className="text-sm text-foreground/90 break-words">{parsed.note}</p>
                    ) : null}
                  </>
                )}
                <p className="text-[11px] text-muted-foreground break-all">
                  Session {row.session_id} · {row.created_at.toISOString()}
                </p>
              </li>
            )
          })}
        </ul>
      </div>
    </div>
  )
}