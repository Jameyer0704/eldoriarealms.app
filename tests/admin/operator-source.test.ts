import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("operator command center", () => {
  it("counts the existing columns and reuses the spend view", () => {
    const admin = read("lib/admin.ts")
    const fnStart = admin.indexOf("export async function loadOperatorKpis")
    expect(fnStart).toBeGreaterThan(-1)
    const nextExport = admin.indexOf("\nexport ", fnStart + 10)
    const fn = admin.slice(fnStart, nextExport === -1 ? undefined : nextExport)
    expect(fn).toMatch(/gameEvents\.created_at/)
    expect(fn).toMatch(/count\(distinct \$\{gameEvents\.session_id\}\)::int/)
    expect(fn).toMatch(/24 \* 60 \* 60 \* 1000/)
    expect(fn).toMatch(/user\.createdAt/)
    expect(fn).toMatch(/anonymous\.eldoria/)
    expect(fn).toMatch(/moderation_report/)
    expect(fn).toMatch(/affiliatePayouts\.status/)
    expect(fn).toMatch(/pending_approval/)
    expect(fn).toMatch(/loadDailySpendView/)
    expect(fn).not.toMatch(/scripts\/023/)
    expect(fn).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("renders KPIs only after the admin redirect gate", () => {
    const page = read("app/admin/page.tsx")
    const loginAt = page.indexOf('redirect("/login")')
    const homeAt = page.indexOf('redirect("/")')
    const loadAt = page.indexOf("loadOperatorKpis(")
    expect(loginAt).toBeGreaterThan(-1)
    expect(homeAt).toBeGreaterThan(loginAt)
    expect(loadAt).toBeGreaterThan(homeAt)
    expect(page).toMatch(/<OperatorOverview/)
    expect(page).toMatch(/overflow-x-hidden/)
    expect(page).toMatch(/env\(safe-area-inset-top\)/)
    expect(page).toMatch(/env\(safe-area-inset-bottom\)/)
    expect(page).not.toMatch(/mature|nsfw|21\+/i)
    const view = read("components/admin/operator-overview.tsx")
    expect(view).toMatch(/href="\/admin\/margins"/)
    expect(view).toMatch(/href="\/admin\/affiliates"/)
    expect(view).toMatch(/href="\/admin\/reports"/)
    expect(view).toMatch(/href="\/api\/health"/)
    expect(view).toMatch(/Active sessions/)
    expect(view).toMatch(/New signups/)
    expect(view).toMatch(/Today's AI spend/)
    expect(view).toMatch(/Open reports/)
    expect(view).toMatch(/Pending payouts/)
    expect(view).toMatch(/min-h-11/)
    expect(view).toMatch(/min-w-0/)
    expect(view).toMatch(/Daily spend is unavailable right now\./)
    expect(view).not.toMatch(/"use client"/)
    expect(view).not.toMatch(/mature|nsfw|21\+/i)
  })
})