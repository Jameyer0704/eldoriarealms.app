import { describe, expect, it } from "vitest"
import { sanitizeAuthReturnPath, authSwitchHref, guestContinueHref } from "@/lib/auth-return-path"
import {
  SAVE_STORY_TURN_THRESHOLD,
  countPlayerActions,
  saveStoryLoginHref,
  saveStorySignupHref,
  shouldShowSaveStoryBanner,
} from "@/lib/game/save-story"

const SESSION = "00000000-0000-4000-8000-000000000001"

describe("save story banner gate", () => {
  it("shows for a guest at two saved turns and hides otherwise", () => {
    expect(SAVE_STORY_TURN_THRESHOLD).toBe(2)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 1, dismissed: false })).toBe(false)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 2, dismissed: false })).toBe(true)
    expect(shouldShowSaveStoryBanner({ isGuest: true, playerActionCount: 9, dismissed: true })).toBe(false)
    expect(shouldShowSaveStoryBanner({ isGuest: false, playerActionCount: 4, dismissed: false })).toBe(false)
  })

  it("counts persisted player actions only", () => {
    expect(
      countPlayerActions([
        { event_type: "narration" },
        { event_type: "player_action" },
        { event_type: "dice_roll" },
        { event_type: "player_action" },
      ]),
    ).toBe(2)
  })

  it("points signup at the campaign, which the sanitizer allows", () => {
    const href = saveStorySignupHref(SESSION)
    expect(href).toBe(`/signup?next=${encodeURIComponent(`/game/${SESSION}`)}`)
    expect(saveStoryLoginHref(SESSION)).toBe(`/login?next=${encodeURIComponent(`/game/${SESSION}`)}`)
    const next = new URL(href, "https://eldoria.app").searchParams.get("next")
    expect(sanitizeAuthReturnPath(next)).toBe(`/game/${SESSION}`)
    expect(href).not.toContain("/auth/continue")
  })

  it("refuses a session id that is not a uuid-shaped token", () => {
    expect(saveStorySignupHref("/login")).toBe("/signup")
    expect(saveStorySignupHref("https://evil.test")).toBe("/signup")
    expect(saveStoryLoginHref("../admin")).toBe("/login")
  })

  it("keeps the auth switch on the campaign and sends guests to sign up first", () => {
    expect(authSwitchHref("login", `/game/${SESSION}`)).toBe(
      `/login?next=${encodeURIComponent(`/game/${SESSION}`)}`,
    )
    expect(authSwitchHref("signup", "/")).toBe("/signup")
    expect(guestContinueHref(`/game/${SESSION}`)).toBe(
      `/signup?next=${encodeURIComponent(`/game/${SESSION}`)}`,
    )
    expect(guestContinueHref("/pricing")).toBe("/signup?next=%2Fpricing")
    expect(guestContinueHref("/auth/continue")).toBe("/signup")
  })
})