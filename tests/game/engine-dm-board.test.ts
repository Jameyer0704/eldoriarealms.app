import { describe, expect, it, vi } from "vitest"
import { buildDmVolatileTail } from "@/lib/ai/dm-context"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { PLACES } from "@/lib/content/places"
import { QUESTS } from "@/lib/content/quests"
import { lookupItem } from "@/lib/content/items"
import { lookupQuest } from "@/lib/content/quests"
import { stops } from "@/lib/game/world-view"
import { formatLibraryRow } from "@/lib/content/library"
import { lookupNpc } from "@/lib/content/npcs"
import {
  applyCanonTags,
  hydrateCanonFields,
  parseCanonTags,
  validateTurnAgainstCanon,
} from "@/lib/game/canon"
import { applyBondTagsToMemory } from "@/lib/game/bonds"
import { applyMoveTagsToMemory, parseMoveTags } from "@/lib/game/location-presence"
import { parseDMResponse } from "@/lib/game/response-parser"
import { createEmptyStoryMemory, parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { readWorldClock } from "@/lib/game/world-clock"
import { locationById, resolveLocationId, type LocationId } from "@/lib/game/locations"

const mechanics = {
  skillBlock: "  Stealth: +2",
  classFeatures: "  - Sneak Attack",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

function questForRegion(regionId: string): string {
  const q = QUESTS.find((row) => row.regionId === regionId)
  if (!q) throw new Error(`missing quest fixture for ${regionId}`)
  return q.id
}

function seedNpc(memory: StoryMemory, npcId: string) {
  const def = lookupNpc(npcId)
  if (!def) throw new Error(`unknown npc ${npcId}`)
  memory.npcs.push({
    id: npcId,
    name: def.name,
    role: def.mechanical.slice(0, 48),
    voice: def.voice,
    want: def.want,
    secret: "—",
    gender: def.gender,
    romanceable: false,
    affection: 1,
    trust: 1,
    tension: 0,
    disposition: "neutral",
    lastSeen: memory.scene.where,
    stage: "stranger",
    metTurns: 1,
  })
}

function memoryForDm(location: string, npcId: string, activeQuestId: string): StoryMemory {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.scene = { where: location, present: [npcId], timeOfDay: "dusk", tension: 2, beat: "rising" }
  memory.heldItemIds = ["lantern_bullseye", "potion_of_healing"]
  memory.activeQuestId = activeQuestId
  memory.doneObjectiveIds = []
  seedNpc(memory, npcId)
  return memory
}

function volatileTail(location: string, memory: StoryMemory): string {
  return buildDmVolatileTail({
    mature: false,
    loveInterest: "anyone",
    memory,
    storySummary: "",
    partyInfo: "- Mira",
    sessionName: "Board test",
    location,
    identityLine: "Mira (she/her, woman)",
    mechanics,
  })
}

/** Harbor graph nodes get ## LOCATION; campaign PLACES landmarks do not (resolveLocationId is undefined). */
const REGIONAL_LOCATION_PROMPT_ABSENT =
  "content PLACES landmark names are not harbor travel-graph LocationIds, so buildDmVolatileTail omits ## LOCATION (lib/ai/dm-context.ts resolveLocationId)"

type LocationPromptExpect =
  | { mode: "block"; locationId: LocationId }
  | { mode: "absent"; reason: string }

const regionCases = [
  ...ELDORIA_REGIONS.map((region) => {
    const place = PLACES.find((p) => p.regionId === region.id)!
    const rivervaleHub = region.id === "rivervale"
    return {
      label: region.id,
      location: place.name,
      npcId: place.anchors[0]!.npcId,
      questId: questForRegion(region.id),
      locationPrompt: (rivervaleHub
        ? { mode: "block", locationId: "loc_lantern_bridge" }
        : { mode: "absent", reason: REGIONAL_LOCATION_PROMPT_ABSENT }) satisfies LocationPromptExpect,
    }
  }),
  {
    label: "harbor",
    location: stops.quay,
    npcId: "ysra_venn",
    questId: questForRegion("rivervale"),
    locationPrompt: { mode: "block", locationId: "loc_harbor_docks" } satisfies LocationPromptExpect,
  },
]

describe("AI DM prompt context (mocked unit — no live models)", () => {
  it.each(regionCases)(
    "buildDmVolatileTail includes library/NPC/quest and expected LOCATION prompt for $label",
    ({ location, npcId, questId, locationPrompt, label }) => {
      const memory = memoryForDm(location, npcId, questId)
      const tail = volatileTail(location, memory)
      expect(tail).toContain(`Location: ${location}`)

      const quest = lookupQuest(questId)
      expect(quest).toBeTruthy()
      expect(tail).toContain(quest!.name)

      for (const itemId of memory.heldItemIds ?? []) {
        const item = lookupItem(itemId)
        expect(item).toBeTruthy()
        expect(tail).toContain(item!.name)
      }

      const npc = lookupNpc(npcId)
      expect(npc).toBeTruthy()
      expect(tail).toContain(npc!.name)
      expect(tail).toContain("### Library")
      expect(
        tail,
        "library block should include the formatted row for scene-present NPCs via buildDmVolatileTail → presentNpcIdsFromMemory",
      ).toContain(formatLibraryRow(npc!))

      const resolved =
        resolveLocationId(memory.scene.where) ?? resolveLocationId(location)
      if (locationPrompt.mode === "block") {
        expect(resolved, `expected ${label} to resolve to ${locationPrompt.locationId}`).toBe(
          locationPrompt.locationId,
        )
        expect(tail).toContain("## LOCATION")
        expect(tail).toContain(locationById(locationPrompt.locationId).name)
      } else {
        expect(resolved, locationPrompt.reason).toBeUndefined()
        expect(tail, locationPrompt.reason).not.toContain("\n## LOCATION\n")
      }
    },
  )
})

describe("DM API routes (mocked unit)", () => {
  it("POST /api/dm rejects unauthenticated callers", async () => {
    vi.resetModules()
    class AuthRequiredError extends Error {}
    vi.doMock("@/lib/auth", () => ({
      AuthRequiredError,
      requirePlayUser: vi.fn(async () => {
        throw new AuthRequiredError()
      }),
    }))
    vi.doMock("@/app/actions/game-engine-actions", () => ({
      sendPlayerAction: vi.fn(),
    }))
    const { POST } = await import("@/app/api/dm/route")
    const res = await POST(
      new Request("http://local.test/api/dm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId: "00000000-0000-4000-8000-000000000001", action: "look" }),
      }),
    )
    expect(res.status).toBe(401)
    vi.resetModules()
  })

  it("POST /api/dm forwards signed-in play users to sendPlayerAction", async () => {
    vi.resetModules()
    const sendPlayerAction = vi.fn(async () => undefined)
    vi.doMock("@/lib/auth", () => ({
      AuthRequiredError: class extends Error {},
      requirePlayUser: vi.fn(async () => ({ id: "user-signed-in" })),
    }))
    vi.doMock("@/lib/security/origin", () => ({ rejectCrossOrigin: () => null }))
    vi.doMock("@/app/actions/game-engine-actions", () => ({ sendPlayerAction }))
    const { POST } = await import("@/app/api/dm/route")
    const sessionId = "00000000-0000-4000-8000-000000000002"
    const res = await POST(
      new Request("http://local.test/api/dm", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ sessionId, action: "I listen" }),
      }),
    )
    expect(res.status).toBe(200)
    expect(sendPlayerAction).toHaveBeenCalledWith(sessionId, "I listen")
    vi.resetModules()
  })

  it.todo(
    "separate PG-13 guest stream from signed-in mature path — both use requirePlayUser today (lib/auth.ts:63-74); needs route-level content-mode fixture",
  )
})

describe("DM mechanical tag merges (mocked unit — production helpers, not engine persistence)", () => {
  it("applies MOVE, BOND, ITEM parse, location, and dice metadata via production merge helpers", () => {
    const base = memoryForDm("Harbor Docks", "ysra_venn", questForRegion("rivervale"))
    base.scene.present = ["ysra_venn"]
    const narration = [
      "The market exhales salt. [LOCATION: Salt Market]",
      "[BOND: ysra_venn | kindness]",
      "[MOVE: ysra_venn | loc_salt_market]",
      "[ITEM_GAINED: lantern_bullseye, type: gear, value: 1]",
      "🎲 ROLL: d20+3 for Stealth (DC 14)",
    ].join(" ")
    const parsed = parseDMResponse(narration)
    expect(parsed.newLocation).toBe("Salt Market")
    expect(parsed.diceRollRequested?.expression).toMatch(/d20/)
    expect(parsed.itemsGained?.some((i) => i.name === "lantern_bullseye")).toBe(true)

    let updated: StoryMemory = hydrateCanonFields({
      ...base,
      scene: {
        ...base.scene,
        where: parsed.newLocation ?? base.scene.where,
        present: base.scene.present ?? [],
      },
    }) as StoryMemory
    const clock = readWorldClock(updated as unknown as Record<string, unknown>)
    const turn = (updated.facts?.length ?? 0) + 1
    updated = applyBondTagsToMemory(updated, parsed.bondEvents, {
      day: clock.day,
      turn,
      presentNpcIds: ["ysra_venn"],
    })
    const moves = parseMoveTags(narration)
    expect(moves).toHaveLength(1)
    updated = applyMoveTagsToMemory(updated, moves)
    expect(updated.npcLocationOverrides?.ysra_venn).toBe("loc_salt_market")

    const ysra = updated.npcs.find((n) => n.id === "ysra_venn")
    expect(ysra && ysra.affection).toBeGreaterThan(0)

    const roundTrip = parseStoryMemory(JSON.parse(JSON.stringify(updated)))
    expect(roundTrip?.scene.where).toBe("Salt Market")
    expect(roundTrip?.npcLocationOverrides?.ysra_venn).toBe("loc_salt_market")
    expect(roundTrip?.npcs.find((n) => n.id === "ysra_venn")?.affection).toBe(ysra?.affection)
  })

  it("applies canon fact tags through validateTurnAgainstCanon and applyCanonTags", () => {
    let memory = hydrateCanonFields(createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" }))
    const tags = parseCanonTags("[FACT: world | none | 2 | Registry names wash at dusk]")
    const validation = validateTurnAgainstCanon(memory, tags, {
      damageTaken: 0,
      healed: 0,
      shortRest: false,
      longRest: false,
      inventoryStoryItemIds: [],
    })
    memory = applyCanonTags(memory, validation)
    const saved = parseStoryMemory(JSON.parse(JSON.stringify(memory)))
    expect(saved?.canonFacts?.some((f) => f.text.includes("Registry"))).toBe(true)
  })

  it.todo(
    "full post-turn memory persistence via persistStoryMemoryAfterTurn in app/actions/game-engine-actions.ts (~2305-2398) — E-owned; includes updateStoryMemoryFromTurn, dead-NPC filter, bumpCanonTurnCount, DB write",
  )
})