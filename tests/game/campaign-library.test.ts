import { describe, expect, it } from "vitest"
import {
  clearArchivedAt,
  formatLastPlayed,
  parseArchivedAt,
  sanitizeCampaignTitle,
  stampArchivedAt,
  toCampaignCard,
} from "@/lib/game/campaign-library"

describe("campaign library pure helpers", () => {
  it("bounds titles to plain 2–80 character text", () => {
    expect(sanitizeCampaignTitle("  Ash Court  ")).toBe("Ash Court")
    expect(sanitizeCampaignTitle("A")).toBeNull()
    expect(sanitizeCampaignTitle("   ")).toBeNull()
    expect(sanitizeCampaignTitle("<b>Hi</b>")).toBe("bHi/b")
    expect(sanitizeCampaignTitle("Line\nTwo")).toBe("Line Two")
    expect(sanitizeCampaignTitle("x".repeat(81))?.length).toBe(80)
    expect(sanitizeCampaignTitle(12)).toBeNull()
    expect(sanitizeCampaignTitle("Ok")).toBe("Ok")
  })

  it("stamps and clears archivedAt without dropping other keys", () => {
    const raw = { version: 1, npcs: [{ id: "a" }], bookmarks: [{ id: "e" }] }
    const stamped = stampArchivedAt(raw, "2026-06-01T00:00:00.000Z")
    expect(stamped).toMatchObject({ version: 1, archivedAt: "2026-06-01T00:00:00.000Z" })
    expect(stamped?.bookmarks).toEqual([{ id: "e" }])
    expect(clearArchivedAt(stamped)?.archivedAt).toBeUndefined()
    expect(clearArchivedAt(stamped)?.bookmarks).toEqual([{ id: "e" }])
    expect(stampArchivedAt(null, "2026-06-01T00:00:00.000Z")).toBeNull()
    expect(stampArchivedAt(["nope"], "2026-06-01T00:00:00.000Z")).toBeNull()
  })

  it("keeps only real timestamps", () => {
    expect(parseArchivedAt("2026-06-01T00:00:00.000Z")).toBe("2026-06-01T00:00:00.000Z")
    expect(parseArchivedAt("not-a-date")).toBeUndefined()
    expect(parseArchivedAt(1)).toBeUndefined()
  })

  it("labels last played from a fixed clock", () => {
    const now = Date.parse("2026-06-01T12:00:00.000Z")
    expect(formatLastPlayed(null, now)).toBe("Not started")
    expect(formatLastPlayed("2026-06-01T11:59:30.000Z", now)).toBe("Just now")
    expect(formatLastPlayed("2026-06-01T11:00:00.000Z", now)).toBe("1 hr ago")
    expect(formatLastPlayed("2026-06-01T10:48:00.000Z", now)).toBe("1 hr ago")
    expect(formatLastPlayed("2026-05-30T12:00:00.000Z", now)).toBe("May 30")
  })

  it("reads a driver timestamp and shows the current Tideglass watch without spending an AI turn", () => {
    const input = {
      sessionId: "fixture", name: "Tideglass", status: "playing" as const,
      viewerUserId: "u", ownerUserId: "u", characterName: "Mira", location: "Tide Observatory",
      portraitUrl: null, portraitAssetKey: null, scenarioLabel: null, turnCount: 0,
      lastPlayedAt: "2026-06-01T11:00:00Z", nowMs: Date.parse("2026-06-01T12:00:00Z"),
    }
    const card = toCampaignCard({...input, memory:{tideglass:{version:1,moves:["writ"]}}})
    expect(card.voyageLead).toContain("Seal of the Ninth Bell")
    const quay = { starterScenarioId: "sunken-court", tideglass:{version:1,moves:["writ"]} }
    expect(toCampaignCard({...input, location:"Rivervale", memory:quay}).location).toBe("Tide Observatory")
    expect(toCampaignCard({...input, location:"Rivervale", memory:quay, maxPlayers:3}).location).toBe("Rivervale")
    expect(card.prologueLabel).toContain("First bell")
    expect(card.turnCount).toBe(0)
    const chapter = toCampaignCard({...input, memory:{tideglass:{version:1,moves:["writ","trade","pact","restore","bell"]}}})
    expect(chapter.prologueLabel).toContain("The Bell Below · High tide")
    const handoff = toCampaignCard({...input, memory:{tideglass:{version:1,moves:["writ","trade","pact","restore","court"]}}})
    expect(handoff.prologueLabel).toContain("First turn at court")
    expect(handoff.voyageLead).toContain("thirteenth name")
    const entered = toCampaignCard({...input, turnCount: 3, memory:{tideglass:{version:1,moves:["writ","trade","pact","restore","court"]}}})
    expect(entered.voyageLead).toBeUndefined()
    const continued = toCampaignCard({...input, memory:{}, turnCount:1})
    expect(continued.lastPlayedLabel).toBe("1 hr ago")
    expect(continued.prologueLabel).toBeUndefined()
  })

  it("projects card fields for owners and portraits", () => {
    const now = Date.parse("2026-06-01T12:00:00.000Z")
    const card = toCampaignCard({
      sessionId: "00000000-0000-0000-0000-000000000001",
      name: " Test ",
      status: "playing",
      ownerUserId: "owner",
      viewerUserId: "guest",
      memory: {},
      characterName: "Mira",
      location: "Rivervale",
      portraitUrl: "https://cdn.example/p.png",
      portraitAssetKey: "archetype.knight",
      scenarioLabel: "The Sunken Court",
      turnCount: 3.9,
      lastPlayedAt: new Date("2026-06-01T11:00:00.000Z"),
      nowMs: now,
    })
    expect(card.isOwner).toBe(false)
    expect(card.turnCount).toBe(3)
    expect(card.portraitUrl).toBe("https://cdn.example/p.png")
    expect(card.portraitAssetKey).toBeNull()
    expect(card.lastPlayedLabel).toBe("1 hr ago")
  })
})

describe("Tideglass resume location", () => {
  const input = {
    sessionId: "harbor",
    name: "Harbor",
    status: "playing" as const,
    viewerUserId: "owner",
    ownerUserId: "owner",
    characterName: "Mira",
    location: "  Winter Market  ",
    portraitUrl: null,
    portraitAssetKey: null,
    scenarioLabel: null,
    turnCount: 0,
    lastPlayedAt: "2026-06-01T11:00:00Z",
    nowMs: Date.parse("2026-06-01T12:00:00Z"),
  }
  const memory = {
    starterScenarioId: "sunken-court",
    tideglass: { version: 1, moves: [] },
    playerNotes: "PRIVATE",
  }
  const outing = { at: "tavern", revision: 1, met: false, danced: false }
  const visit = { ...memory, tideglass: { ...memory.tideglass, outing } }

  it("shows the actual free play location and recency instead of the first decision", () => {
    const card = toCampaignCard({ ...input, memory, turnCount: 2 })
    expect(card.location).toBe("Winter Market")
    expect(card.lastPlayedLabel).toBe("1 hr ago")
    expect(card.prologueLabel).toBeUndefined()
    expect(card.voyageLead).toBeUndefined()
  })

  it("honors a narrator snapshot after chat expiry without exposing it on the shelf", () => {
    const card = toCampaignCard({
      ...input, memory: { ...visit, lastTurn: { memory: { secret: "PRIVATE" } } },
    })
    expect(card.location).toBe("Winter Market")
    expect(card.prologueLabel).toBe("Free play · Saved")
    expect(card.voyageLead).toBeUndefined()
    expect(JSON.stringify(card)).not.toContain("PRIVATE")
  })

  it("recovers the saved outing when the seat lacks a location", () => {
    const card = toCampaignCard({ ...input, location: null, memory: visit })
    expect(card.location).toBe("The Lantern & Lark")
    expect(card.prologueLabel).toBe("Exploring Tideglass Harbor")
    expect(card.voyageLead).toBeUndefined()
    expect(card.lastPlayedLabel).not.toBe("Not started")
  })

  it("shows an authored goal after a saved quest action even with older chat", () => {
    const card = toCampaignCard({
      ...input, memory: { ...memory, tideglass: { version: 1, moves: ["writ"] }, rewindSpent: true },
      turnCount: 2,
    })
    expect(card.location).toBe("Tide Observatory")
    expect(card.prologueLabel).toContain("First bell")
    expect(card.voyageLead).toContain("Seal of the Ninth Bell")
  })

  it("keeps private outing information off another seat's card", () => {
    const card = toCampaignCard({ ...input, viewerUserId: "other", memory: visit })
    expect(card.location).toBe("Winter Market")
    expect(card.prologueLabel).toBeUndefined()
    expect(card.voyageLead).toBeUndefined()
    expect(JSON.stringify(card)).not.toContain("PRIVATE")
  })
})
