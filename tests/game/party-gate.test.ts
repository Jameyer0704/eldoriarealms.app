import { describe, expect, it } from "vitest"
import {
  JOIN_AGE_GATE_MESSAGE,
  JOIN_KICKED_MESSAGE,
  PARTY_MUTE_MARK,
  PARTY_MUTED_MESSAGE,
  canEnableMature,
  isKicked,
  isPlayerFacingCondition,
  isPlayerMuted,
  joinBlock,
  parseModerationReport,
  rememberKick,
  serializeModerationReport,
  tableNarrationMode,
  withPlayerMuted,
} from "@/lib/game/party-gate"
import { compactMemoryForPrompt, createEmptyStoryMemory, parseStoryMemory } from "@/lib/game/story-memory"

const BANNED = /mature|nsfw|21\+/i

describe("join gate", () => {
  it("blocks a non-adult from a mature room and allows them into standard", () => {
    expect(joinBlock({ contentMode: "mature", adult: false, kicked: false })).toBe("age")
    expect(joinBlock({ contentMode: "standard", adult: false, kicked: false })).toBe("open")
    expect(joinBlock({ contentMode: null, adult: false, kicked: false })).toBe("open")
    expect(joinBlock({ contentMode: "mature", adult: true, kicked: false })).toBe("open")
  })

  it("kicked wins over age", () => {
    expect(joinBlock({ contentMode: "mature", adult: false, kicked: true })).toBe("kicked")
  })

  it("public sentences stay 18+ without banned marketing words", () => {
    for (const line of [JOIN_AGE_GATE_MESSAGE, JOIN_KICKED_MESSAGE, PARTY_MUTED_MESSAGE]) {
      expect(line).not.toMatch(BANNED)
      expect(line).toMatch(/18|host|muted|removed/i)
    }
    expect(JOIN_AGE_GATE_MESSAGE).toMatch(/18 or older/)
  })
})

describe("mute token", () => {
  it("toggles __party_muted without dropping other conditions", () => {
    const on = withPlayerMuted(["Blessed", "__char_meta:{}"], true)
    expect(isPlayerMuted(on)).toBe(true)
    expect(on).toContain("Blessed")
    expect(withPlayerMuted(on, false)).not.toContain(PARTY_MUTE_MARK)
  })
})

describe("kicks", () => {
  it("remembers a user id once and caps at 50", () => {
    let gate = { kickedUserIds: [] as string[] }
    gate = rememberKick(gate, "user-a")
    gate = rememberKick(gate, "user-a")
    expect(gate.kickedUserIds).toEqual(["user-a"])
    expect(isKicked(gate, "user-a")).toBe(true)
    for (let i = 0; i < 60; i++) gate = rememberKick(gate, `u${i}`)
    expect(gate.kickedUserIds).toHaveLength(50)
  })

  it("round-trips partyGate and keeps it out of the DM memory block", () => {
    const base = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    const saved = { ...base, partyGate: { kickedUserIds: ["11111111-1111-4111-8111-111111111111"] } }
    const parsed = parseStoryMemory(saved)
    expect(parsed?.partyGate?.kickedUserIds).toEqual(["11111111-1111-4111-8111-111111111111"])
    expect(compactMemoryForPrompt(parsed!)).not.toContain("11111111")
  })
})

describe("table mode", () => {
  it("requires every seat and the actor before narration stays mature", () => {
    expect(canEnableMature({ hostAdult: true, everySeatAdult: false })).toBe(false)
    expect(canEnableMature({ hostAdult: true, everySeatAdult: true })).toBe(true)
    expect(tableNarrationMode({
      contentMode: "mature",
      everySeatAdult: false,
      actorAdult: true,
    })).toBe("standard")
    expect(tableNarrationMode({
      contentMode: "mature",
      everySeatAdult: true,
      actorAdult: true,
    })).toBe("mature")
    expect(tableNarrationMode({
      contentMode: "standard",
      everySeatAdult: true,
      actorAdult: true,
    })).toBe("standard")
  })
})

describe("reports", () => {
  it("round-trips a bounded report and rejects garbage", () => {
    const raw = serializeModerationReport({
      v: 1,
      target: "player",
      targetPlayerId: "p1",
      reason: "harassment",
      note: "x".repeat(400),
    })
    const parsed = parseModerationReport(raw)
    expect(parsed?.note).toHaveLength(280)
    expect(parsed?.reason).toBe("harassment")
    expect(parseModerationReport("hello")).toBeNull()
    expect(parseModerationReport(JSON.stringify({ v: 1, target: "room", reason: "nope", note: "" }))).toBeNull()
  })
})

describe("mechanical conditions", () => {
  it("rejects internal marks and keeps ordinary conditions", () => {
    expect(isPlayerFacingCondition("__party_muted")).toBe(false)
    expect(isPlayerFacingCondition("__char_meta:{}")).toBe(false)
    expect(isPlayerFacingCondition("poisoned")).toBe(true)
    expect(isPlayerFacingCondition("")).toBe(false)
  })
})