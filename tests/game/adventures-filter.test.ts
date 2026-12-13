import { describe, expect, it } from "vitest"
import type { CampaignLibraryCard } from "@/lib/game/campaign-library"
import {
  ADVENTURE_PINS_KEY,
  filterAdventures,
  readAdventurePins,
  toggleAdventurePin,
} from "@/lib/game/adventures-filter"

function card(
  partial: Partial<CampaignLibraryCard> & Pick<CampaignLibraryCard, "sessionId">,
): CampaignLibraryCard {
  return {
    name: "Adventure",
    status: "playing",
    archivedAt: null,
    isOwner: true,
    characterName: null,
    portraitUrl: null,
    portraitAssetKey: null,
    location: "Rivervale",
    scenarioLabel: null,
    turnCount: 0,
    lastPlayedAt: null,
    lastPlayedLabel: "Not started",
    party: "solo",
    createdAt: "",
    ...partial,
  }
}

describe("adventures filter", () => {
  it("matches search fields safely", () => {
    const cards = [
      card({ sessionId: "a", name: "Castle Run", characterName: "Mira", party: "solo" }),
      card({ sessionId: "b", name: "Other", location: "Harbor", scenarioLabel: "The Sunken Crown", party: "coop" }),
      card({ sessionId: "c", name: "abc", location: "Deep Rivervale", party: "solo" }),
    ]
    expect(
      filterAdventures({ cards, query: "mira", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["a"])
    expect(
      filterAdventures({ cards, query: "sunken", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["b"])
    expect(
      filterAdventures({ cards, query: "rivervale", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["a", "c"])
    expect(
      filterAdventures({ cards, query: "MIRA", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["a"])
    expect(
      filterAdventures({ cards, query: ".*", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual([])
    expect(
      filterAdventures({ cards, query: "İ", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual([])
    const pad = "x".repeat(80)
    expect(
      filterAdventures({
        cards: [card({ sessionId: "long", name: `${pad}tail`, party: "solo" })],
        query: `${pad}more-padding`,
        filter: "all",
        sort: "recent",
        pinnedIds: [],
      }).map((c) => c.sessionId),
    ).toEqual(["long"])
  })

  it("filters by party and pinned ids", () => {
    const cards = [
      card({ sessionId: "solo-1", party: "solo" }),
      card({ sessionId: "coop-1", party: "coop" }),
    ]
    expect(
      filterAdventures({ cards, query: "", filter: "solo", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["solo-1"])
    expect(
      filterAdventures({ cards, query: "", filter: "coop", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["coop-1"])
    expect(
      filterAdventures({
        cards,
        query: "",
        filter: "pinned",
        sort: "recent",
        pinnedIds: ["coop-1"],
      }).map((c) => c.sessionId),
    ).toEqual(["coop-1"])
  })

  it("sorts and pins cards", () => {
    const cards = [
      card({ sessionId: "b", turnCount: 2, lastPlayedAt: "2026-01-02T00:00:00.000Z", createdAt: "2026-01-02T00:00:00.000Z" }),
      card({ sessionId: "a", turnCount: 10, lastPlayedAt: "2026-01-01T00:00:00.000Z", createdAt: "2026-01-01T00:00:00.000Z" }),
      card({ sessionId: "c", turnCount: 1, lastPlayedAt: null, createdAt: "2026-01-03T00:00:00.000Z" }),
    ]
    expect(
      filterAdventures({ cards, query: "", filter: "all", sort: "turns", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["a", "b", "c"])
    expect(
      filterAdventures({ cards, query: "", filter: "all", sort: "newest", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["c", "b", "a"])
    expect(
      filterAdventures({ cards, query: "", filter: "all", sort: "recent", pinnedIds: [] }).map((c) => c.sessionId),
    ).toEqual(["b", "a", "c"])
    const pinnedFirst = filterAdventures({
      cards,
      query: "",
      filter: "all",
      sort: "recent",
      pinnedIds: ["c", "missing-pin"],
    }).map((c) => c.sessionId)
    expect(pinnedFirst[0]).toBe("c")
  })

  it("reads and toggles adventure pins in storage", () => {
    expect(readAdventurePins(null)).toEqual([])
    const data: Record<string, string> = {}
    const storage = {
      getItem(key: string) {
        return data[key] ?? null
      },
      setItem(key: string, value: string) {
        data[key] = value
      },
      removeItem(key: string) {
        delete data[key]
      },
    } as unknown as Storage
    const id = "11111111-1111-4111-8111-111111111111"
    expect(toggleAdventurePin(storage, id)).toEqual([id])
    expect(readAdventurePins(storage)).toEqual([id])

    const ids: string[] = []
    for (let i = 0; i < 40; i++) {
      ids.push(`00000000-0000-4000-8000-${String(i).padStart(12, "0")}`)
    }
    storage.setItem(ADVENTURE_PINS_KEY, JSON.stringify(ids))
    const extra = "22222222-2222-4222-8222-222222222222"
    const after = toggleAdventurePin(storage, extra)
    expect(after).toHaveLength(40)
    expect(after[0]).toBe(ids[1])
    expect(after.at(-1)).toBe(extra)

    const badRead = {
      getItem: () => JSON.stringify(["not-a-uuid", id]),
      setItem: () => {},
    } as unknown as Storage
    expect(readAdventurePins(badRead)).toEqual([id])

    const throwing = {
      getItem: () => JSON.stringify([id]),
      setItem: () => {
        throw new Error("denied")
      },
    } as unknown as Storage
    expect(toggleAdventurePin(throwing, extra)).toEqual([id])
  })
})