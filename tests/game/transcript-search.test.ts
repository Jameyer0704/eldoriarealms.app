import { describe, expect, it } from "vitest"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import {
  TRANSCRIPT_MATCH_CAP,
  TRANSCRIPT_SCAN_CAP,
  searchTranscript,
  transcriptSnippet,
  type TranscriptSearchMessage,
} from "@/lib/game/transcript-search"

function msg(partial: Partial<TranscriptSearchMessage> & Pick<TranscriptSearchMessage, "id" | "message">): TranscriptSearchMessage {
  return {
    eventType: "narration",
    playerId: null,
    ...partial,
  }
}

describe("transcript search", () => {
  it("matches a case-insensitive substring and keeps the original casing", () => {
    const snippet = transcriptSnippet("The Lantern fell.", "lantern")
    expect(snippet).toEqual({
      before: "The ",
      match: "Lantern",
      after: " fell.",
      matchStart: 4,
      matchEnd: 11,
    })
  })

  it("clamps the window and adds ellipses only on the cut sides", () => {
    const text = `${"a".repeat(80)}Lantern${"b".repeat(80)}`
    const snippet = transcriptSnippet(text, "Lantern")
    expect(snippet?.match).toBe("Lantern")
    expect(snippet?.before.startsWith("…")).toBe(true)
    expect(snippet?.after.endsWith("…")).toBe(true)
    expect(snippet && snippet.matchStart >= 0 && snippet.matchEnd <= text.length).toBe(true)
  })

  it("does not treat regex metacharacters as a pattern", () => {
    const snippet = transcriptSnippet("a (b) c", "(b)")
    expect(snippet?.match).toBe("(b)")
    expect(transcriptSnippet("abc", ".*")).toBeNull()
  })

  it("returns null for an empty query and for a query whose lowercase length changes", () => {
    expect(transcriptSnippet("Lantern", "  ")).toBeNull()
    expect(transcriptSnippet("Lantern", "")).toBeNull()
    expect(transcriptSnippet("Lantern", "İ")).toBeNull()
  })

  it("searches decoded narration and ignores the choice suffix", () => {
    const hidden = encodeNarrationMessage("The road is quiet.", ["Search the cellar"])
    const result = searchTranscript({
      messages: [msg({ id: "n1", message: hidden })],
      query: "cellar",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(result.hits).toEqual([])
    const visible = searchTranscript({
      messages: [msg({ id: "n1", message: hidden })],
      query: "quiet",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(visible.hits.map((hit) => hit.messageId)).toEqual(["n1"])
    expect(visible.hits[0]?.snippet.match.toLowerCase()).toBe("quiet")
  })

  it("filters my actions, dice, and bookmarks", () => {
    const messages: TranscriptSearchMessage[] = [
      msg({ id: "a1", eventType: "player_action", playerId: "me", message: "**You:** I open the lantern" }),
      msg({ id: "a2", eventType: "player_action", playerId: "them", message: "**Mira:** I open the lantern" }),
      msg({ id: "d1", eventType: "dice_roll", playerId: "me", message: "Stealth check: 17" }),
      msg({ id: "s1", eventType: "system", playerId: null, message: "The lantern flickers" }),
    ]
    const mine = searchTranscript({
      messages,
      query: "lantern",
      filter: "actions",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(mine.hits.map((hit) => hit.messageId)).toEqual(["a1"])
    const dice = searchTranscript({
      messages,
      query: "17",
      filter: "dice",
      currentPlayerId: "me",
      bookmarkedIds: ["s1"],
    })
    expect(dice.hits.map((hit) => hit.messageId)).toEqual(["d1"])
    const saved = searchTranscript({
      messages,
      query: "lantern",
      filter: "bookmarked",
      currentPlayerId: "me",
      bookmarkedIds: ["s1"],
    })
    expect(saved.hits.map((hit) => hit.messageId)).toEqual(["s1"])
  })

  it("keeps one hit per message, newest first, and flags the cap", () => {
    const messages = Array.from({ length: TRANSCRIPT_SCAN_CAP + 5 }, (_, index) =>
      msg({ id: `m${index}`, message: `note ${index} lantern` }),
    )
    const result = searchTranscript({
      messages,
      query: "lantern",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(result.truncated).toBe(true)
    expect(result.hits).toHaveLength(TRANSCRIPT_MATCH_CAP)
    expect(result.hits[0]?.messageId).toBe(`m${TRANSCRIPT_SCAN_CAP + 4}`)
    const dropped = searchTranscript({
      messages: [msg({ id: "old", message: "lantern" })].concat(messages.slice(1)),
      query: "lantern",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(dropped.hits.some((hit) => hit.messageId === "old")).toBe(false)
  })

  it("ignores a non-string message instead of throwing", () => {
    const result = searchTranscript({
      messages: [msg({ id: "bad", message: null as unknown as string }), msg({ id: "ok", message: "Lantern" })],
      query: "lantern",
      filter: "all",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(result.hits.map((hit) => hit.messageId)).toEqual(["ok"])
  })

  it("returns no hits for a blank query", () => {
    const result = searchTranscript({
      messages: [msg({ id: "n1", message: "Lantern" })],
      query: "   ",
      filter: "bookmarked",
      currentPlayerId: "me",
      bookmarkedIds: ["n1"],
    })
    expect(result).toEqual({ hits: [], truncated: false })
  })

  it("filters reacted narration when a query is present", () => {
    const messages = [
      msg({ id: "n1", message: "The lantern held" }),
      msg({ id: "n2", message: "The road held" }),
    ]
    const reacted = searchTranscript({
      messages,
      query: "held",
      filter: "reacted",
      currentPlayerId: "me",
      bookmarkedIds: [],
      reactedIds: ["n1"],
    })
    expect(reacted.hits.map((hit) => hit.messageId)).toEqual(["n1"])
    const blank = searchTranscript({
      messages,
      query: "   ",
      filter: "reacted",
      currentPlayerId: "me",
      bookmarkedIds: [],
      reactedIds: ["n1"],
    })
    expect(blank).toEqual({ hits: [], truncated: false })
    const missing = searchTranscript({
      messages,
      query: "held",
      filter: "reacted",
      currentPlayerId: "me",
      bookmarkedIds: [],
    })
    expect(missing.hits).toEqual([])
  })
})