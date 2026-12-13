import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import {
  buildAdventurerStats,
  countRecruitedCompanions,
  ownedCampaignFromRow,
} from "@/lib/game/campaign-stats"

const STATUSES = ["waiting", "playing", "paused", "finished"] as const

function row(partial: {
  id: string
  name?: string
  status?: string
  updatedAt?: string
  archivedAt?: string
  turns?: number
  recruited?: { id: string; name: string }[]
}) {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.companions = [
    ...(partial.recruited ?? []).map((c) => ({
      id: c.id,
      name: c.name,
      role: "ally",
      recruited: true,
      affection: 1,
      romanceable: false,
    })),
    {
      id: "bystander",
      name: "Not Met",
      role: "npc",
      recruited: false,
      affection: 0,
      romanceable: false,
    },
  ]
  if (partial.archivedAt) memory.archivedAt = partial.archivedAt
  return ownedCampaignFromRow({
    id: partial.id,
    name: partial.name ?? "Hollow Crown",
    status: partial.status ?? "playing",
    updatedAt: partial.updatedAt ?? "2026-12-01T00:00:00.000Z",
    storyMemory: memory,
    turnCount: partial.turns ?? 0,
  })
}

describe("adventurer stats", () => {
  it("counts recruited companions once per campaign", () => {
    const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
    memory.companions = [
      { id: "Ash", name: "Ashfang", role: "wolf", recruited: true, affection: 1, romanceable: false },
      { id: "ash", name: "Ashfang", role: "wolf", recruited: true, affection: 1, romanceable: false },
      { id: "miri", name: "  ", role: "squire", recruited: true, affection: 1, romanceable: false },
      { id: "nope", name: "Shade", role: "spy", recruited: false, affection: 3, romanceable: false },
    ]
    expect(countRecruitedCompanions(memory)).toBe(1)
    expect(countRecruitedCompanions(null)).toBe(0)
  })

  it("splits active and archived, sums turns, and picks the latest resumable campaign", () => {
    const stats = buildAdventurerStats({
      unlockedMilestones: 3.9,
      campaigns: [
        row({
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          status: "playing",
          updatedAt: "2026-12-02T00:00:00.000Z",
          turns: 4,
          recruited: [{ id: "a", name: "Ash" }],
        }),
        row({
          id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
          status: "playing",
          updatedAt: "2026-12-02T00:00:00.000Z",
          turns: 1,
        }),
        row({
          id: "cccccccc-cccc-4ccc-8ccc-cccccccccccc",
          status: "finished",
          updatedAt: "2026-12-13T00:00:00.000Z",
          turns: 9,
        }),
        row({
          id: "dddddddd-dddd-4ddd-8ddd-dddddddddddd",
          status: "playing",
          archivedAt: "2026-12-10T00:00:00.000Z",
          updatedAt: "2026-12-12T00:00:00.000Z",
          turns: 2,
          recruited: [{ id: "a", name: "Ash" }],
        }),
      ],
    })
    expect(stats.totalCampaigns).toBe(4)
    expect(stats.activeCampaigns).toBe(3)
    expect(stats.archivedCampaigns).toBe(1)
    expect(stats.totalTurns).toBe(16)
    expect(stats.companionsMet).toBe(2)
    expect(stats.unlockedMilestones).toBe(3)
    expect(stats.milestoneTotal).toBe(8)
    expect(stats.latest).toEqual({
      sessionId: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      title: "Hollow Crown",
    })
    expect(STATUSES).toContain("paused")
  })

  it("hides resume when every campaign is archived or finished, and clamps junk", () => {
    const none = buildAdventurerStats({
      unlockedMilestones: Number.NaN,
      campaigns: [
        row({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", status: "finished" }),
        row({ id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb", archivedAt: "not-a-date" }),
      ],
    })
    expect(none.latest?.sessionId).toBe("bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb")
    expect(none.unlockedMilestones).toBe(0)
    const archived = buildAdventurerStats({
      unlockedMilestones: 99,
      campaigns: [row({ id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa", archivedAt: "2026-01-01T00:00:00.000Z" })],
    })
    expect(archived.latest).toBeNull()
    expect(archived.activeCampaigns).toBe(0)
    expect(archived.archivedCampaigns).toBe(1)
    expect(archived.unlockedMilestones).toBe(8)
    const empty = buildAdventurerStats({ unlockedMilestones: 0, campaigns: [] })
    expect(empty.totalCampaigns).toBe(0)
    expect(empty.latest).toBeNull()
    const titled = ownedCampaignFromRow({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      name: "  x ",
      status: "nope",
      updatedAt: null,
      storyMemory: null,
      turnCount: -4,
    })
    expect(titled.title).toBe("Adventure")
    expect(titled.status).toBe("finished")
    expect(titled.turnCount).toBe(0)
    expect(titled.updatedAtMs).toBe(0)
  })

  it("keeps going when a campaign row or its memory is malformed", () => {
    const broken = ownedCampaignFromRow({
      id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
      name: "Hollow Crown",
      status: "playing",
      updatedAt: "2026-12-02T00:00:00.000Z",
      storyMemory: {
        version: 1,
        npcs: [null, { id: "npc", name: "Lyra" }],
        companions: [null, { id: "a", name: "Ash", recruited: true, affection: 1, romanceable: false }],
        archivedAt: "2026-12-01T00:00:00.000Z",
        facts: [],
      },
      turnCount: 2,
    })
    expect(broken.companionsMet).toBe(1)
    expect(broken.archivedAt).toBeTruthy()
    expect(broken.status).toBe("playing")
    const stats = buildAdventurerStats({
      unlockedMilestones: 0,
      campaigns: [
        broken,
        ownedCampaignFromRow({
          id: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
          name: "Still Going",
          status: "paused",
          updatedAt: "2026-12-03T00:00:00.000Z",
          storyMemory: null,
          turnCount: Number.NaN,
        }),
      ],
    })
    expect(stats.latest).toEqual({
      sessionId: "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
      title: "Still Going",
    })
    expect(stats.archivedCampaigns).toBe(1)
    expect(stats.totalTurns).toBe(2)
  })

  it("keeps the stats copy PG-13", () => {
    const banned = /mature|adult|nsfw|18\+|21\+/i
    for (const rel of ["lib/game/campaign-stats.ts", "components/game/campaign-stats-summary.tsx"]) {
      expect(fs.readFileSync(rel, "utf8")).not.toMatch(banned)
    }
  })
})