import Link from "next/link"
import { redirect } from "next/navigation"
import { getAuthSession } from "@/lib/auth"
import { isAdmin } from "@/lib/admin"
import { loadMarginDashboard } from "@/lib/billing/margin-query"
import { loadDailySpendView } from "@/lib/billing/spend-breaker"
import { MarginDashboardView } from "@/components/admin/margin-dashboard"
import { Button } from "@/components/ui/button"
import { ArrowLeft, ChevronLeft, ChevronRight } from "lucide-react"

export const dynamic = "force-dynamic"
export const metadata = { title: "Margins — Admin" }

function shiftMonth(yearMonth: string, delta: number): string {
  const m = yearMonth.match(/^(\d{4})-(\d{2})$/)
  if (!m) return yearMonth
  const date = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1 + delta, 1))
  const y = date.getUTCFullYear()
  const mo = String(date.getUTCMonth() + 1).padStart(2, "0")
  return `${y}-${mo}`
}

function defaultMonth(): string {
  const now = new Date()
  return `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, "0")}`
}

export default async function AdminMarginsPage({
  searchParams,
}: {
  searchParams: Promise<{ month?: string }>
}) {
  const session = await getAuthSession()
  if (!session?.user) redirect("/login")
  if (!(await isAdmin())) redirect("/")

  const params = await searchParams
  const rawMonth = params.month ?? ""
  const yearMonth = /^\d{4}-(0[1-9]|1[0-2])$/.test(rawMonth) ? rawMonth : defaultMonth()
  const [data, breaker] = await Promise.all([loadMarginDashboard(yearMonth), loadDailySpendView()])

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground overflow-x-hidden">
      <div className="relative z-10 max-w-3xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6">
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
            <Link href="/admin">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Admin
            </Link>
          </Button>
          <div className="flex items-center gap-2">
            <Button asChild variant="outline" size="sm" className="min-h-11">
              <Link href={`/admin/margins?month=${shiftMonth(yearMonth, -1)}`}>
                <ChevronLeft className="size-4" />
              </Link>
            </Button>
            <span className="text-sm font-medium tabular-nums">{yearMonth}</span>
            <Button asChild variant="outline" size="sm" className="min-h-11">
              <Link href={`/admin/margins?month=${shiftMonth(yearMonth, 1)}`}>
                <ChevronRight className="size-4" />
              </Link>
            </Button>
          </div>
        </div>
        <h1 className="font-display text-3xl text-gilt text-center">Margins</h1>
        <MarginDashboardView data={data} breaker={breaker} />
      </div>
    </div>
  )
}