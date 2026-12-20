import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { buildDmVolatileTail } from "@/lib/ai/dm-context"
import { ELDORIA_REGIONS } from "@/lib/world/eldoria-bible"
import { PLACES } from "@/lib/content/places"
import { stops } from "@/lib/game/world-view"
import { formatLibraryForPrompt, selectLibraryRows } from "@/lib/game/library-retrieve"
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
function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

const mechanics = {
  skillBlock: "  Stealth: +2",
  classFeatures: "  - Sneak Attack",
  profBonus: 2,
  strMod: 0,
  dexMod: 2,
  playerDying: false,
}

function memoryForDm(location: string, npcId: string): StoryMemory {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.scene = { where: location, present: [npcId], timeOfDay: "dusk", tension: 2, beat: "rising" }
  memory.heldItemIds = ["lantern_bullseye", "potion_of_healing"]
  memory.activeQuestId = "rivervale_lantern_debt"
  memory.doneObjectiveIds = []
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

function presentNpcIdsFromMemory(memory: StoryMemory): string[] {
  const present = memory.scene.present ?? []
  const ids: string[] = []
  for (const token of present) {
    const byId = memory.npcs.find((n) => n.id === token)
    if (byId) {
      ids.push(byId.id)
      continue
    }
    const byName = memory.npcs.find((n) => n.name === token)
    if (byName) ids.push(byName.id)
  }
  return ids
}

/** Tag merges the engine action performs after the model returns (read-only reference). */
function applyDmOutcomeTags(memory: StoryMemory, narration: string): StoryMemory {
  const parsed = parseDMResponse(narration)
  let updated = hydrateCanonFields(memory)
  if (parsed.newLocation) {
    updated = {
      ...updated,
      scene: { ...updated.scene, where: parsed.newLocation, present: updated.scene.present ?? [] },
    }
  }
  const clock = readWorldClock(updated as unknown as Record<string, unknown>)
  const turn = (updated.facts?.length ?? 0) + 1
  let merged: StoryMemory = applyBondTagsToMemory(updated, parsed.bondEvents, {
    day: clock.day,
    turn,
    presentNpcIds: presentNpcIdsFromMemory(updated),
  })
  const moves = parseMoveTags(narration)
  if (moves.length) merged = applyMoveTagsToMemory(merged, moves)
  updated = hydrateCanonFields(merged)
  const validation = validateTurnAgainstCanon(updated, parsed.canonTags, {
    damageTaken: parsed.damageTaken,
    healed: parsed.healed,
    shortRest: parsed.shortRest,
    longRest: parsed.longRest,
    newLocation: parsed.newLocation,
    inventoryStoryItemIds: updated.heldItemIds ?? [],
  })
  updated = applyCanonTags(updated, validation)
  return updated
}

const regionCases = [
  ...ELDORIA_REGIONS.map((region) => {
    const place = PLACES.find((p) => p.regionId === region.id)!
    return {
      label: region.id,
      location: place.name,
      npcId: place.anchors[0]!.npcId,
    }
  }),
  { label: "harbor", location: stops.quay, npcId: "ysra_venn" },
]

describe("AI DM prompt context (mocked — no live models)", () => {
  it.each(regionCases)("includes location, library, and presence for $label", ({ location, npcId }) => {
    const memory = memoryForDm(location, npcId)
    const tail = volatileTail(location, memory)
    expect(tail).toContain(`Location: ${location}`)
    expect(tail).toContain("### Library")
    const rows = selectLibraryRows({
      heldItemIds: memory.heldItemIds ?? [],
      knownPowerIds: [],
      activeQuestId: memory.activeQuestId ?? null,
      doneObjectiveIds: [],
      presentNpcIds: [npcId],
    })
    const library = formatLibraryForPrompt(rows)
    expect(library.length).toBeGreaterThan(0)
    expect(tail).toContain(library.trim().split("\n")[0]!)
    const npc = lookupNpc(npcId)
    if (npc) expect(tail).toContain(npc.name)
    expect(tail).toMatch(/## LOCATION|CURRENT GAME STATE/)
  })

  it("PG-13 stream route and signed-in DM route both call the shared engine action", () => {
    const stream = read("app/api/dm/stream/route.ts")
    expect(stream).toMatch(/sendPlayerAction|streamGameStoryOpening/)
    expect(stream).toMatch(/requirePlayUser/)
    const signed = read("app/api/dm/route.ts")
    expect(signed).toMatch(/sendPlayerAction/)
    expect(signed).toMatch(/requirePlayUser/)
    const narrate = read("app/api/dm/narrate/route.ts")
    expect(narrate).toMatch(/sendPlayerAction/)
  })
})

describe("DM mechanical outcomes survive save/reload", () => {
  it("persists move, bond, item tags, and dice metadata through parseStoryMemory", () => {
    const base = memoryForDm("Harbor Docks", "ysra_venn")
    base.scene.present = ["ysra_venn"]
    const narration = [
      "The market exhales salt. [LOCATION: Salt Market]",
      "[BOND: ysra_venn | kindness]",
      "[MOVE: ysra_venn | loc_salt_market]",
      "🎲 ROLL: d20+3 for Stealth (DC 14)",
    ].join(" ")
    const after = applyDmOutcomeTags(base, narration)
    const parsed = parseDMResponse(narration)
    expect(parsed.newLocation).toBe("Salt Market")
    expect(parsed.diceRollRequested?.expression).toMatch(/d20/)
    expect(after.scene.where).toBe("Salt Market")
    const ysra = after.npcs.find((n) => n.id === "ysra_venn")
    expect(ysra && ysra.affection).toBeGreaterThan(0)
    const reopened = parseStoryMemory(JSON.parse(JSON.stringify(after)))
    expect(reopened?.scene.where).toBe("Salt Market")
    expect(reopened?.npcs.find((n) => n.id === "ysra_venn")?.affection).toBe(ysra?.affection)
  })

  it("applies canon fact tags the engine merge step consumes", () => {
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
})