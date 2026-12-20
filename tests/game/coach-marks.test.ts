import { describe, expect, it } from "vitest"
import { COACH_MARKS, coachStorageKey } from "@/lib/game/coach-marks"

describe("coach marks", () => {
  it("uses one lobby key and one play key", () => {
    expect(coachStorageKey("lobby")).toBe("eldoria_coach_v1_lobby")
    expect(coachStorageKey("play")).toBe("eldoria_coach_v1_play")
    expect(coachStorageKey("lobby")).not.toBe("eldoria_game_guide_v2")
  })

  it("stays PG-13 and names the first choice", () => {
    const blob = `${COACH_MARKS.lobby.title}\n${COACH_MARKS.lobby.body}\n${COACH_MARKS.play.title}\n${COACH_MARKS.play.body}`
    expect(blob).not.toMatch(/mature|nsfw|21\+/i)
    expect(COACH_MARKS.lobby.body).toMatch(/Play Eldoria/)
    expect(COACH_MARKS.lobby.body).not.toMatch(/Play free/i)
    expect(COACH_MARKS.play.body.toLowerCase()).toMatch(/choice|suggested/)
    expect(COACH_MARKS.play.body).not.toMatch(/gold button/i)
    expect(COACH_MARKS.play.title).not.toMatch(/gold/i)
  })
})