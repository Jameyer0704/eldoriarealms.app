import Link from "next/link"
import { redirect } from "next/navigation"
import { getAuthSession } from "@/lib/auth"
import { isAdmin } from "@/lib/admin"
import { loadAdminAffiliateConsole } from "@/lib/affiliates/admin-queries"
import { AdminAffiliateConsole } from "@/components/affiliates/admin-console"
import { Button } from "@/components/ui/button"
import { ArrowLeft } from "lucide-react"

export const dynamic = "force-dynamic"
export const metadata = { title: "Affiliates — Admin" }

export default async function AdminAffiliatesPage() {
  const session = await getAuthSession()
  if (!session?.user) redirect("/login")
  if (!(await isAdmin())) redirect("/")

  const data = await loadAdminAffiliateConsole()

  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-4xl mx-auto px-4 pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-8">
        <div className="flex items-center justify-between">
          <Button asChild variant="outline" size="sm" className="btn-rune border-0 min-h-11">
            <Link href="/admin">
              <ArrowLeft className="size-3.5 mr-1.5" />
              Admin
            </Link>
          </Button>
        </div>
        <h1 className="font-display text-3xl text-gilt text-center">Affiliate administration</h1>
        <AdminAffiliateConsole data={data} />
      </div>
    </div>
  )
}