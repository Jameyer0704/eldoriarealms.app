import { describe, expect, it } from "vitest"
import {
  GAME_SESSION_ACCESS_DENIED,
  isGameSessionAccessDenied,
} from "@/lib/auth/game-session-access"

describe("game session access errors", () => {
  it("recognizes the access-denied error used by getGameSession", () => {
    expect(isGameSessionAccessDenied(new Error(GAME_SESSION_ACCESS_DENIED))).toBe(true)
    expect(isGameSessionAccessDenied(new Error("database unavailable"))).toBe(false)
    expect(isGameSessionAccessDenied("nope")).toBe(false)
  })
})
