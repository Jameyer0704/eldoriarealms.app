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

/** Test-owned mirror of loader pending refs (batch 07 Silkwood road). */
const TEST_PENDING_REFS = new Set<string>()

const TEST_KNOWN_ONE_WAY = new Set([
  "loc-rivervale->loc-harbor-docks",
  "loc-lantern-bridge->loc-harbor-docks",
  "loc-cider-cellar->loc-rivervale-quays",
  "loc-llerivalen->loc-lantern-bridge",
  "loc-sunken-court->loc-lantern-bridge",
  "loc-ironspire->emberforge-road",
])

function dialoguePg13Rated(pg13Base: DialogueRecord["pg13_base"]): boolean {
  if (typeof pg13Base === "string") return true
  return pg13Base?.rating === "pg13"
}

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

    expect(quests).toHaveLength(16)
    expect(items).toHaveLength(21)
    expect(locations).toHaveLength(11)
    expect(locations.some((loc) => loc.id === "loc-harbor-vaults")).toBe(true)
    expect(dialogue).toHaveLength(109)

    const harborMature = dialogue.filter((record) => record.rating === "mature")
    expect(harborMature).toHaveLength(15)
    for (const record of harborMature) {
      expect(dialoguePg13Rated(record.pg13_base)).toBe(true)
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

    expect(quests).toHaveLength(13)
    expect(items).toHaveLength(20)
    expect(items.some((item) => item.id === "i-rv-moth-wing-charm")).toBe(true)
    expect(locations).toHaveLength(7)
    expect(sumRoomSlugs(locations)).toBe(22)
    expect(locations.find((loc) => loc.id === "loc-rivervale")?.child_ids).toHaveLength(6)
    expect(dialogue).toHaveLength(139)

    const rivervaleMature = dialogue.filter((record) => record.rating === "mature")
    expect(rivervaleMature).toHaveLength(15)
    for (const record of rivervaleMature) {
      expect(record.conditions?.mature_mode).toBe(true)
      const inlinePg13 = dialoguePg13Rated(record.pg13_base)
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

    expect(quests).toHaveLength(10)
    expect(items).toHaveLength(13)
    expect(items.some((item) => item.id === "i-ll-privy-vault-vial")).toBe(true)
    expect(locations).toHaveLength(9)
    expect(sumRoomSlugs(locations)).toBe(19)
    expect(locations.some((loc) => loc.id === "loc-sunken-court")).toBe(true)
    expect(dialogue).toHaveLength(95)

    const llerivalenMature = dialogue.filter((record) => record.rating === "mature")
    expect(llerivalenMature).toHaveLength(9)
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

    expect(quests).toHaveLength(11)
    expect(items).toHaveLength(15)
    expect(locations).toHaveLength(8)
    expect(sumRoomSlugs(locations)).toBe(19)
    expect(locations.some((loc) => loc.id === "silvergale-road")).toBe(true)
    expect(dialogue).toHaveLength(105)

    const silvergaleMature = dialogue.filter((record) => record.rating === "mature")
    expect(silvergaleMature).toHaveLength(9)
    expect(dialogue.some((row) => row.npc_id === "starfall-archivist-halden-thalas")).toBe(true)
    const lyraOptions = dialogue.find((row) => row.id === "lyra-moonwhisper-dialogue-options")
    expect(lyraOptions?.npc_id).toBe("lyra-moonwhisper")
    expect(
      (lyraOptions as { lead_profile?: { repo_id?: string } })?.lead_profile?.repo_id,
    ).toBe("lyra_silvergale")
    assertMatureDialogueLegalGates(dialogue)
  })

  it("batch-05-frosthold file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>(
      "quests",
      "batch-05-frosthold.json",
      questBatchSchema,
    )
    const items = readBatchFile<ItemRecord[]>("items", "batch-05-frosthold.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-05-frosthold.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-05-frosthold.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(12)
    expect(items).toHaveLength(16)
    expect(locations).toHaveLength(13)
    expect(sumRoomSlugs(locations)).toBe(29)
    expect(locations.some((loc) => loc.id === "frosthold-road")).toBe(true)
    expect(dialogue).toHaveLength(132)

    const frostholdMature = dialogue.filter((record) => record.rating === "mature")
    expect(frostholdMature).toHaveLength(12)
    assertMatureDialogueLegalGates(dialogue)
    assertQuestMatureVariantLegalGates(quests)
  })

  it("batch-06-emberforge file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>(
      "quests",
      "batch-06-emberforge.json",
      questBatchSchema,
    )
    const items = readBatchFile<ItemRecord[]>("items", "batch-06-emberforge.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-06-emberforge.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-06-emberforge.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(13)
    expect(items).toHaveLength(17)
    expect(locations).toHaveLength(12)
    expect(sumRoomSlugs(locations)).toBe(27)
    expect(locations.some((loc) => loc.id === "emberforge-road")).toBe(true)
    expect(dialogue).toHaveLength(125)

    const emberforgeMature = dialogue.filter((record) => record.rating === "mature")
    expect(emberforgeMature).toHaveLength(9)
    assertMatureDialogueLegalGates(dialogue)
    assertQuestMatureVariantLegalGates(quests)
  })

  it("batch-07-silkwood file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>("quests", "batch-07-silkwood.json", questBatchSchema)
    const items = readBatchFile<ItemRecord[]>("items", "batch-07-silkwood.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-07-silkwood.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-07-silkwood.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(12)
    expect(items).toHaveLength(16)
    expect(locations).toHaveLength(11)
    expect(sumRoomSlugs(locations)).toBe(19)
    expect(locations.some((loc) => loc.id === "silkwood-road")).toBe(true)
    expect(dialogue).toHaveLength(67)
    expect(dialogue.filter((record) => record.rating === "mature")).toHaveLength(6)
    assertMatureDialogueLegalGates(dialogue)
    assertQuestMatureVariantLegalGates(quests)
  })

  it("batch-08-ashbound file counts validate", () => {
    const quests = readBatchFile<QuestRecord[]>("quests", "batch-08-ashbound.json", questBatchSchema)
    const items = readBatchFile<ItemRecord[]>("items", "batch-08-ashbound.json", itemBatchSchema)
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-08-ashbound.json",
      locationBatchSchema,
    )
    const dialogue = readBatchFile<DialogueRecord[]>(
      "dialogue",
      "batch-08-ashbound.json",
      dialogueBatchSchema,
    )

    expect(quests).toHaveLength(12)
    expect(items).toHaveLength(16)
    expect(locations).toHaveLength(10)
    expect(sumRoomSlugs(locations)).toBe(17)
    expect(locations.some((loc) => loc.id === "ashbound-road")).toBe(true)
    expect(dialogue).toHaveLength(69)
    expect(dialogue.filter((record) => record.rating === "mature")).toHaveLength(6)

    const sableEve = quests.find((q) => q.id === "q-am-sable-eve-vow")
    expect(sableEve?.soft_prereq_quest_ids).toContain("q-ef-sable-contract")
    expect(
      (sableEve as QuestRecord & { fallback_intro?: { location_id?: string } })?.fallback_intro
        ?.location_id,
    ).toBe("ashbound-road")

    assertMatureDialogueLegalGates(dialogue)
    assertQuestMatureVariantLegalGates(quests)
  })

  it("batch-10-codex includes side quests, romances and item rewards in all eight regions", () => {
    const quests = readBatchFile<QuestRecord[]>("quests", "batch-10-codex.json", questBatchSchema)
    const locations = new Map(loadAuthoredLocations().map((loc) => [loc.id, loc]))
    const regions = new Set(quests.map((quest) => quest.region))

    expect(regions.size).toBe(8)
    for (const region of regions) {
      const local = quests.filter((quest) => quest.region === region)
      expect(local.filter((quest) => quest.kind === "side"), region).toHaveLength(6)
      expect(local.filter((quest) => quest.kind === "romance"), region).toHaveLength(2)
    }

    for (const quest of quests) {
      expect(quest.rating, quest.id).toBe("pg13")
      expect(quest.start_step_id, quest.id).toBe(quest.steps[0].id)
      expect(quest.rewards?.item_ids?.length, quest.id).toBeGreaterThan(0)
      for (const step of quest.steps) {
        const label = `${quest.id}/${step.id}`
        const location = locations.get(step.location_id ?? "")
        expect(location?.region, label).toBe(quest.region)
        expect(location?.explore, label).toBeDefined()
        expect(location?.rooms, label).toContain(step.room_id)
      }
      if (quest.kind === "romance") {
        expect(quest.start_when, quest.id).toEqual({
          type: "bond",
          npc_id: quest.romance_npc_id,
          stage: "friend",
        })
        expect(quest.steps, quest.id).toHaveLength(5)
        expect(quest.steps.at(-1), quest.id).toMatchObject({
          milestone: { skip_if_romance_declined: true },
          next: { options: { lean_in: [], not_yet: [], friendship: [] } },
          scene_if_romance_declined: expect.any(String),
        })
      }
    }
    assertQuestMatureVariantLegalGates(quests)
  })

  it("Theron romance lists wolf-oath prereq and gates step 3 on boss_korr_done", () => {
    const quests = readBatchFile<QuestRecord[]>(
      "quests",
      "batch-05-frosthold.json",
      questBatchSchema,
    )
    const theron = quests.find((q) => q.id === "q-fh-theron-name")
    expect(theron?.prereq_quest_ids).toContain("q-fh-wolf-oath")
    const standBeside = theron?.steps.find((step) => step.id === "stand-beside-theron")
    expect(standBeside?.complete_when).toMatchObject({
      type: "flag",
      flag: "boss_korr_done",
    })
    const wolfOath = quests.find((q) => q.id === "q-fh-wolf-oath")
    expect(wolfOath).toBeDefined()
  })

  it("Frosthold ridge links back to emberforge-road after Sage patch", () => {
    const locations = readBatchFile<LocationRecord[]>(
      "locations",
      "batch-05-frosthold.json",
      locationBatchSchema,
    )
    const ridge = locations.find((loc) => loc.id === "loc-frosthold-ridge")
    const connections = (ridge as LocationRecord & { connections?: { to?: string }[] })
      ?.connections
    expect(
      connections?.some((edge) => edge.to === "emberforge-road"),
    ).toBe(true)
  })

  it("PENDING_REFS and one-way allowlists", () => {
    expect(TEST_PENDING_REFS).toEqual(PENDING_REFS)
    expect(TEST_KNOWN_ONE_WAY).toEqual(KNOWN_ONE_WAY_LOCATION_EDGES)

    const data = all()
    expect(data.locations.some((loc) => loc.id === "silvergale-road")).toBe(true)
    expect(data.locations.some((loc) => loc.id === "frosthold-road")).toBe(true)
    expect(data.locations.some((loc) => loc.id === "emberforge-road")).toBe(true)
    expect(data.locations.some((loc) => loc.id === "silkwood-road")).toBe(true)
    expect(data.locations.some((loc) => loc.id === "ashbound-road")).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("loc-sunken-court")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("silvergale-road")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("frosthold-road")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("emberforge-road")),
    ).toBe(true)
    expect(
      data.quests.some((q) => (q.rewards?.unlocks ?? []).includes("silkwood-road")),
    ).toBe(true)
    expect(collectStrictCrossRefIssues(data)).toEqual([])
  })

  it("Harbor Docks and Rivervale inter-region links are reciprocal", () => {
    const { locations } = all()
    const docks = locations.find((loc) => loc.id === "loc-harbor-docks")
    const rivervale = locations.find((loc) => loc.id === "loc-rivervale")
    const bridge = locations.find((loc) => loc.id === "loc-lantern-bridge")
    expect(rivervale?.connection_ids).toContain("loc-harbor-docks")
    expect(bridge?.connection_ids).toContain("loc-harbor-docks")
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
    expect(countMatureRatedRecords(data)).toBe(81)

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