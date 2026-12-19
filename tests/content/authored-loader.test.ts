import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import { afterEach, describe, expect, it } from "vitest"
import {
  filterByContentRating,
  loadAuthoredDialogue,
  loadAuthoredItems,
  loadAuthoredLocations,
  loadAuthoredQuests,
} from "@/lib/content/authored"

const tempRoots: string[] = []

function makeContentRoot(): string {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "eldoria-content-"))
  tempRoots.push(root)
  for (const kind of ["quests", "items", "locations", "dialogue"] as const) {
    fs.mkdirSync(path.join(root, kind), { recursive: true })
  }
  return root
}

function writeBatch(
  contentRoot: string,
  kind: "quests" | "items" | "locations" | "dialogue",
  fileName: string,
  records: unknown[],
) {
  fs.writeFileSync(
    path.join(contentRoot, kind, fileName),
    `${JSON.stringify(records, null, 2)}\n`,
    "utf8",
  )
}

afterEach(() => {
  for (const root of tempRoots.splice(0)) {
    fs.rmSync(root, { recursive: true, force: true })
  }
})

describe("authored content loader", () => {
  it("loads valid quest, item, location, and dialogue batches", () => {
    const contentRoot = makeContentRoot()

    writeBatch(contentRoot, "locations", "core.json", [
      {
        id: "eldoria-gate",
        name: "Eldoria Gate",
        kind: "city",
        region: "heartlands",
        description: "The southern gate.",
        rating: "pg13",
      },
    ])

    writeBatch(contentRoot, "items", "starter.json", [
      {
        id: "travelers-charm",
        name: "Traveler's Charm",
        kind: "gear",
        rarity: "common",
        description: "A small ward against bad weather.",
        rating: "pg13",
      },
    ])

    writeBatch(contentRoot, "quests", "intro.json", [
      {
        id: "first-steps",
        title: "First Steps",
        kind: "main",
        region: "heartlands",
        summary: "Learn the lay of the land.",
        steps: [
          {
            id: "reach-gate",
            objective: "Reach Eldoria Gate",
            journal_text: "The gate looms ahead.",
            location_id: "eldoria-gate",
          },
        ],
        rewards: { item_ids: ["travelers-charm"], xp: 10 },
        rating: "pg13",
      },
    ])

    writeBatch(contentRoot, "dialogue", "guard.json", [
      {
        id: "gate-guard-greeting",
        npc_id: "gate-guard",
        context: "greeting",
        lines: [{ speaker: "npc", text: "State your business." }],
        rating: "pg13",
      },
    ])

    expect(loadAuthoredLocations({ contentRoot })).toHaveLength(1)
    expect(loadAuthoredItems({ contentRoot })).toHaveLength(1)
    expect(loadAuthoredQuests({ contentRoot, strictCrossRefs: true })).toHaveLength(1)
    expect(loadAuthoredDialogue({ contentRoot })).toHaveLength(1)
  })

  it("rejects duplicate ids across batches of the same kind", () => {
    const contentRoot = makeContentRoot()
    const quest = {
      id: "shared-id",
      title: "A",
      kind: "side",
      region: "heartlands",
      summary: "One",
      steps: [
        { id: "step-a", objective: "A", journal_text: "A" },
      ],
      rating: "pg13",
    }
    writeBatch(contentRoot, "quests", "a.json", [quest])
    writeBatch(contentRoot, "quests", "b.json", [{ ...quest, title: "B" }])

    expect(() => loadAuthoredQuests({ contentRoot })).toThrow(/Duplicate quest id/)
  })

  it("rejects invalid ids and ratings", () => {
    const contentRoot = makeContentRoot()
    writeBatch(contentRoot, "items", "bad.json", [
      {
        id: "Bad_Item",
        name: "Oops",
        kind: "gear",
        rarity: "common",
        description: "Nope",
        rating: "teen",
      },
    ])

    expect(() => loadAuthoredItems({ contentRoot })).toThrow(/Validation failed/)
  })

  it("preserves unknown extra fields via passthrough", () => {
    const contentRoot = makeContentRoot()
    writeBatch(contentRoot, "items", "extras.json", [
      {
        id: "mystery-token",
        name: "Mystery Token",
        kind: "collectible",
        rarity: "rare",
        description: "Writers can extend records safely.",
        rating: "pg13",
        future_flag: true,
        author_notes: "not consumed yet",
      },
    ])

    const [item] = loadAuthoredItems({ contentRoot })
    expect(item).toMatchObject({
      id: "mystery-token",
      future_flag: true,
      author_notes: "not consumed yet",
    })
  })

  it("filterByContentRating hides mature content by default (PG-13 / guests)", () => {
    const records = [
      { id: "safe", rating: "pg13" as const },
      { id: "adult", rating: "mature" as const },
    ]

    expect(filterByContentRating(records, false)).toEqual([{ id: "safe", rating: "pg13" }])
    expect(filterByContentRating(records, true)).toHaveLength(2)
  })
})