import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("play entry redirects", () => {
  it("sends a signed-out game, join, and adventures request to sign-up first", () => {
    const game = read("app/game/[sessionId]/page.tsx")
    const gamePageStart = game.indexOf("export default async function GamePage")
    expect(gamePageStart).toBeGreaterThan(-1)
    const gamePage = game.slice(gamePageStart)
    expect(gamePage).toMatch(/signupRedirect/)
    expect(gamePage.indexOf("signupRedirect")).toBeLessThan(gamePage.indexOf("GameContent"))
    expect(game).toMatch(/\/game\/\$\{sessionId\}/)

    const join = read("app/join/[sessionId]/page.tsx")
    expect(join.indexOf("signupRedirect")).toBeGreaterThan(-1)
    expect(join.indexOf("signupRedirect")).toBeLessThan(
      join.indexOf("getUserId") === -1 ? join.length : join.indexOf("getUserId"),
    )
    expect(join).not.toMatch(/getUserId\(/)

    const adventures = read("app/adventures/page.tsx")
    const adventuresStart = adventures.indexOf("export default async function AdventuresPage")
    const adventuresPage = adventures.slice(adventuresStart)
    expect(adventuresPage.indexOf("signupRedirect")).toBeLessThan(
      adventuresPage.indexOf("listCampaignLibrary"),
    )
    expect(adventures).toMatch(/\/adventures/)
  })

  it("does not offer guest play on the auth form", () => {
    const form = read("components/auth/auth-form.tsx")
    expect(form).not.toMatch(/Continue as guest/)
    expect(form).not.toMatch(/guestContinueHref/)
  })
})