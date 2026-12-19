import { describe, expect, it } from "vitest"
import { nextRomanceStage, qualifiesConfession } from "@/lib/game/bonds/stage-gates"

describe("stage gates", () => {
  it("advances one stage when gates hold", () => {
    const next = nextRomanceStage("stranger", {
      affection: 2,
      trust: 0,
      tension: 0,
      metTurns: 3,
      romanceable: true,
    })
    expect(next).toBe("acquaintance")
  })

  it("does not advance on a betrayal turn", () => {
    const next = nextRomanceStage("friend", {
      affection: 6,
      trust: 4,
      tension: 2,
      metTurns: 5,
      romanceable: true,
      blockedThisTurn: true,
    })
    expect(next).toBe("friend")
  })

  it("stops non-romanceable npcs at friend", () => {
    const next = nextRomanceStage("friend", {
      affection: 9,
      trust: 9,
      tension: 0,
      metTurns: 10,
      romanceable: false,
      secretShared: true,
      confessionAccepted: true,
    })
    expect(next).toBe("friend")
  })

  it("requires confession gate for beloved qualification", () => {
    expect(
      qualifiesConfession({ affection: 8, trust: 5, tension: 2, romanceable: true }),
    ).toBe(true)
    expect(
      qualifiesConfession({ affection: 8, trust: 5, tension: 4, romanceable: true }),
    ).toBe(false)
  })

  it("labels declined romance as close friend via stageLabel path", () => {
    const next = nextRomanceStage("spark", {
      affection: 6,
      trust: 4,
      tension: 2,
      metTurns: 5,
      romanceable: true,
      romanceDeclined: true,
    })
    expect(next).toBe("friend")
  })
})