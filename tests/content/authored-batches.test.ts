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
  KNOWN_ONE_WAY_LOCATION_EDGES,
  loadAuthoredQuests,
  locationBatchSchema,
  PENDING_REFS,
  questBatchSchema,
  type DialogueRecord,
  type ItemRecord,
  type LocationRecord,
  type QuestRecord,
} from "@/lib/content/authored"
import {
  assertMatureDialogueLegalGates,
  assertQuestMatureVariantLegalGates,
} from "./mature-legal-gates"

const CONTENT_ROOT = path.join(process.cwd(), "content", "eldoria")

/** Test-owned mirror of loader pending refs (batch 05 Frosthold road). */
const TEST_PENDING_REFS = new Set(["frosthold-road"])

const TEST_KNOWN_ONE_WAY = new Set(["silvergale-road->loc-sunken-court"])

function readBatchFile<T>(kind: string, fileName: string, schema: { parse: (data: unknown) => T }): T {
  const raw = fs.readFileSync(path.join(CONTENT_ROOT, kind, fileName), "utf8")
  return schema.parse(JSON.parse(raw) as unknown)
}

function sumRoomSlugs(locations: LocationRecord[]): number {
  return locations.reduce((total, loc) => total + (loc.rooms?.length ?? 0), 0)
}

function strictIssuesAllowingPending(input: {
  quests: QuestRecord[]
  items: ItemRecord[]
  locations: LocationRecord[]
  dialogue: DialogueRecord[]
}) {
  return collectStrictCrossRefIssues(input).filter((issue) =>
    Array.from(TEST_PENDING_REFS).every((ref) => !issue.includes(`"${ref}"`)),
  )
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
    assertMatureDialogueLegalGates(dialogue)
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
    expect(items).toHaveLength(18)
    expect(items.some((item) => item.id === "i-rv-moth-wing-charm")).toBe(true)
    expect(locations).toHaveLength(7)
    expect(sumRoomSlugs(locations)).toBe(20)
    expect(locations.find((loc) => loc.id === "loc-rivervale")?.child_ids).toHaveLength(6)
    expect(dialogue).toHaveLength(109)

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
    assertMatureDialogueLegalGates(dialogue)
  })

  it("batch-03-llerivalen file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>(
      "quests",
      "batch-03-llerivalen.json",
      questBatchSchema,
    )
    const items = readBatchFile<ItemRecord[]>("items", "batch-03-llerivalen.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-03-llerivalen.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-03-llerivalen.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(8)
    expect(items).toHaveLength(10)
    expect(locations).toHaveLength(9)
    expect(sumRoomSlugs(locations)).toBe(17)
    expect(locations.some((loc) => loc.id === "loc-sunken-court")).toBe(true)
    expect(dialogue).toHaveLength(35)

    const llerivalenMature = dialogue.filter((record) => record.rating === "mature")
    expect(llerivalenMature).toHaveLength(3)
    for (const record of llerivalenMature) {
      expect(record.conditions?.mature_mode).toBe(true)
    }
    assertMatureDialogueLegalGates(dialogue)
    assertQuestMatureVariantLegalGates(quests)
  })

  it("batch-04-silvergale file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>(
      "quests",
      "batch-04-silvergale.json",
      questBatchSchema,
    )
    const items = readBatchFile<ItemRecord[]>("items", "batch-04-silvergale.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-04-silvergale.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-04-silvergale.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(9)
    expect(items).toHaveLength(13)
    expect(locations).toHaveLength(8)
    expect(sumRoomSlugs(locations)).toBe(16)
    expect(locations.some((loc) => loc.id === "silvergale-road")).toBe(true)
    expect(dialogue).toHaveLength(45)

    const silvergaleMature = dialogue.filter((record) => record.rating === "mature")
    expect(silvergaleMature).toHaveLength(3)
    const lyraOptions = dialogue.find((row) => row.id === "lyra-moonwhisper-dialogue-options")
    expect(lyraOptions?.npc_id).toBe("lyra-moonwhisper")
    expect(
      (lyraOptions as { lead_profile?: { repo_id?: string } })?.lead_profile?.repo_id,
    ).toBe("lyra_silvergale")
    assertMatureDialogueLegalGates(dialogue)
  })

  it("PENDING_REFS and one-way allowlists", () => {
    expect(TEST_PENDING_REFS).toEqual(PENDING_REFS)
    expect(TEST_KNOWN_ONE_WAY).toEqual(KNOWN_ONE_WAY_LOCATION_EDGES)

    const data = all()
    expect(data.locations.some((loc) => loc.id === "silvergale-road")).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("loc-sunken-court")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("silvergale-road")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("frosthold-road")),
    ).toBe(true)
    expect(collectStrictCrossRefIssues(data)).toEqual([])
  })

  it("Harbor Docks and Rivervale inter-region links are reciprocal", () => {
    const { locations } = all()
    const docks = locations.find((loc) => loc.id === "loc-harbor-docks")
    const rivervale = locations.find((loc) => loc.id === "loc-rivervale")
    const bridge = locations.find((loc) => loc.id === "loc-lantern-bridge")
    expect(docks?.connection_ids).toContain("loc-rivervale")
    expect(docks?.connection_ids).toContain("loc-lantern-bridge")
    expect(rivervale?.connection_ids).toContain("loc-harbor-docks")
    expect(bridge?.connection_ids).toContain("loc-harbor-docks")
    expect(bridge?.connection_ids).toContain("loc-llerivalen")
    expect(bridge?.connection_ids).toContain("loc-sunken-court")
  })

  it("combined loader passes strict cross-refs except PENDING_REFS", () => {
    expect(strictIssuesAllowingPending(all())).toEqual([])
  })

  it("every location connection is reciprocal across loaded batches", () => {
    const { locations } = all()
    expect(collectNonReciprocalConnectionIssues(locations)).toEqual([])
  })

  it("PG-13 filter removes all mature-rated dialogue records across batches", () => {
    const data = all()
    expect(countMatureRatedRecords(data)).toBe(30)

    const filtered = [
      ...filterByContentRating(data.quests, false),
      ...filterByContentRating(data.items, false),
      ...filterByContentRating(data.locations, false),
      ...filterByContentRating(data.dialogue, false),
    ]
    expect(filtered.some((record) => record.rating === "mature")).toBe(false)
    const totalRecords =
      data.quests.length +
      data.items.length +
      data.locations.length +
      data.dialogue.length
    expect(filtered).toHaveLength(totalRecords - countMatureRatedRecords(data))
  })
})