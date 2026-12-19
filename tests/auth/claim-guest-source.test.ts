import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("claim guest games source", () => {
  it("moves owner, seat, and turn audit rows in one transaction", () => {
    const src = read("app/actions/auth-actions.ts")
    const start = src.indexOf("export async function claimGuestGames")
    const end = src.indexOf("export async function deleteGuestTale")
    const fn = src.slice(start, end)
    expect(fn).toMatch(/db\.transaction/)
    expect(fn).toMatch(/gameSessions/)
    expect(fn).toMatch(/owner_user_id/)
    expect(fn).toMatch(/players/)
    expect(fn).toMatch(/aiAuditLog/)
    expect(fn).toMatch(/clearAnonCookies/)
    expect(fn.indexOf("db.transaction")).toBeLessThan(fn.indexOf("clearAnonCookies"))
    expect(fn).not.toMatch(/grantCredits|generateText|maybeGrantPlayerReferralOnFirstTurn/)
  })

  it("does not leave the auth screens when claim throws", () => {
    const form = read("components/auth/auth-form.tsx")
    const cont = read("app/auth/continue/page.tsx")
    expect(form).toMatch(/We saved your login, but the guest story is not attached yet/)
    expect(form).toMatch(/authSwitchHref/)
    expect(form).not.toMatch(/guestContinueHref/)
    expect(cont).toMatch(/We saved your login, but the guest story is not attached yet/)
    expect(cont).toMatch(/Try again/)
    expect(cont).toMatch(/Go to the lobby/)
    expect(cont).toMatch(/min-h-12/)
    expect(cont).toMatch(/overflow-x-hidden/)
    expect(cont).toMatch(/safe-area-inset-bottom/)
    expect(cont).not.toMatch(/mature|nsfw|21\+/i)
  })
})