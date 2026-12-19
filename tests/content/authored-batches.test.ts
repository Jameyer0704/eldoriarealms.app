import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"
import {
  collectNonReciprocalConnectionIssues,
  collectStrictCrossRefIssues,
  countMatureRatedRecords,
  dialogueBatchSchema,
  filterByContentRating,
  itemBatchSchema,
  loadAuthoredDialogue,
  loadAuthoredItems,
  loadAuthoredLocations,
  loadAuthoredQuests,
  locationBatchSchema,
  questBatchSchema,
  type DialogueRecord,
  type ItemRecord,
  type LocationRecord,
  type QuestRecord,
} from "@/lib/content/authored"

const CONTENT_ROOT = path.join(process.cwd(), "content", "eldoria")

function readBatchFile<T>(kind: string, fileName: string, schema: { parse: (data: unknown) => T }): T {
  const raw = fs.readFileSync(path.join(CONTENT_ROOT, kind, fileName), "utf8")
  return schema.parse(JSON.parse(raw) as unknown)
}

function sumRoomSlugs(locations: LocationRecord[]): number {
  return locations.reduce((total, loc) => total + (loc.rooms?.length ?? 0), 0)
}

describe("authored JSON batches", () => {
  const all = () => {
    const opts = { strictCrossRefs: true as const }
    return {
      quests: loadAuthoredQuests(opts),
      items: loadAuthoredItems(opts),
      locations: loadAuthoredLocations(opts),
      dialogue: loadAuthoredDialogue(opts),
    }
  }

  it("batch-01-harbor file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>("quests", "batch-01-harbor.json", questBatchSchema)
    const items = readBatchFile<ItemRecord[]>("items", "batch-01-harbor.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-01-harbor.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-01-harbor.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(15)
    expect(items).toHaveLength(19)
    expect(locations).toHaveLength(9)
    expect(dialogue).toHaveLength(79)

    const harborMature = dialogue.filter((record) => record.rating === "mature")
    expect(harborMature).toHaveLength(12)
    for (const record of harborMature) {
      expect(record.pg13_base?.rating).toBe("pg13")
      expect(record.conditions?.mature_mode).toBe(true)
    }
  })

  it("batch-02-rivervale file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>("quests", "batch-02-rivervale.json", questBatchSchema)
    const items = readBatchFile<ItemRecord[]>("items", "batch-02-rivervale.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-02-rivervale.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-02-rivervale.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(12)
    expect(items).toHaveLength(17)
    expect(locations).toHaveLength(7)
    expect(sumRoomSlugs(locations)).toBe(20)
    expect(locations.find((loc) => loc.id === "loc-rivervale")?.child_ids).toHaveLength(6)
    expect(dialogue).toHaveLength(97)

    const rivervaleMature = dialogue.filter((record) => record.rating === "mature")
    expect(rivervaleMature).toHaveLength(12)
    for (const record of rivervaleMature) {
      expect(record.conditions?.mature_mode).toBe(true)
      const inlinePg13 = record.pg13_base?.rating === "pg13"
      const fallbackPg13 =
        record.requires_pg13_base === true &&
        typeof record.pg13_fallback_id === "string" &&
        record.pg13_fallback_id.length > 0
      expect(inlinePg13 || fallbackPg13).toBe(true)
    }
  })

  it("combined loader passes strict cross-refs", () => {
    expect(collectStrictCrossRefIssues(all())).toEqual([])
  })

  it("every location connection is reciprocal across loaded batches", () => {
    const { locations } = all()
    expect(collectNonReciprocalConnectionIssues(locations)).toEqual([])
  })

  it("PG-13 filter removes all 24 mature-rated records from both batches", () => {
    const data = all()
    expect(countMatureRatedRecords(data)).toBe(24)

    const filtered = [
      ...filterByContentRating(data.quests, false),
      ...filterByContentRating(data.items, false),
      ...filterByContentRating(data.locations, false),
      ...filterByContentRating(data.dialogue, false),
    ]
    expect(filtered.some((record) => record.rating === "mature")).toBe(false)
    expect(filtered).toHaveLength(27 + 36 + 16 + 176 - 24)
  })
})