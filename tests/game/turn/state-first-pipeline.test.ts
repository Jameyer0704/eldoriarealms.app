import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { resolveTurnIntent, resolveTypedTravelDestination } from "@/lib/game/turn/turn-intent"
import { commitAtmosphere, weatherForLocation } from "@/lib/game/turn/turn-travel"
import { buildAuthoritativeFactsBlock } from "@/lib/game/turn/turn-narrator"
import { combatIsActive } from "@/lib/game/turn/turn-combat"
import { journalPinView } from "@/lib/game/quests/journal-pin"
import { settleAuthoredTurnOnSave } from "@/lib/game/quests/settle-turn"
import { completeOpeningScene } from "@/lib/game/quests/opening-complete"
import { readQuestProgress } from "@/lib/game/quests/progress"
import type { StoryMemory } from "@/lib/game/story-memory"

function harborMemory(): StoryMemory {
  return completeOpeningScene(
    createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone", start: "harbor" }),
  )
}

describe("state-first turn pipeline", () => {
  it("resolves typed travel, pickup, and named NPC talk against authoritative state", () => {
    const memory = harborMemory()
    const travel = resolveTurnIntent({
      action: "I go to the Tide Observatory.",
      memory,
      location: "Harbor Docks",
    })
    expect(travel.kind).toBe("travel")
    expect(travel.destinationId).toBe("loc_tide_observatory")

    const pickup = resolveTurnIntent({
      action: "I pick up the salt glass bead.",
      memory,
      location: "Harbor Docks",
    })
    expect(pickup.kind).toBe("pickup")
    expect(pickup.pickupItemIds).toContain("i_salt_glass_bead")
    expect(pickup.pickupHotspotId).toBe("hs-salt-glass-bead")

    const talkMemory = {
      ...memory,
      npcs: [
        {
          id: "cael_maren",
          name: "Lord Cael Maren",
          role: "local",
          voice: "calm",
          want: "answers",
          secret: "",
          gender: "man",
          romanceable: false,
          affection: 0,
          disposition: "curious",
          lastSeen: "",
        },
      ],
      scene: { ...memory.scene, where: "Maren Manor", present: ["cael_maren"] },
    } as StoryMemory
    const talk = resolveTurnIntent({
      action: "I confront Lord Cael Maren about the forged wax seal.",
      memory: talkMemory,
      location: "Maren Manor",
    })
    expect(talk.kind).toBe("talk")
    expect(talk.interactedNpcId).toBe("cael_maren")
  })

  it("passes interactedNpcId through hotspot talk turns", () => {
    const memory = {
      ...harborMemory(),
      world: { currentLocationId: "loc_maren_manor", discoveredLocationIds: ["loc_maren_manor"], deadNpcIds: [] },
      scene: { where: "Maren Manor", present: ["cael_maren"], timeOfDay: "night", tension: 3, beat: "talk" },
    } as unknown as StoryMemory
    const intent = resolveTurnIntent({
      action: "I talk to Lord Cael Maren.",
      memory,
      location: "Maren Manor",
      exploreTurn: {
        locationId: "loc-maren-manor",
        action: {
          id: "talk-1",
          sessionId: "sess",
          source: "tap",
          verb: "talk",
          target: { kind: "npc", id: "hs-npc-cael-maren" },
          clientTurn: 1,
        },
      },
    })
    expect(intent.interactedNpcId).toBe("cael_maren")
  })

  it("commits Maren Manor rain and night lighting before narration", () => {
    const memory = {
      clock: { day: 1, time: "afternoon" },
      scene: { timeOfDay: "afternoon", where: "Maren Manor" },
      questProgress: [
        {
          questId: "q_harbor_names_that_fade",
          status: "active",
          currentStepIds: ["trace_buyer"],
          doneStepIds: [],
        },
      ],
    }
    expect(weatherForLocation("loc_maren_manor", "afternoon", memory)).toBe("rain")
    const committed = commitAtmosphere(memory, "loc_maren_manor")
    expect(committed.atmosphere.weather).toBe("rain")
    expect(committed.atmosphere.timeOfDay).toBe("night")
    expect(committed.atmosphere.lighting).toBe("night")
    expect(committed.memory.weather).toBe("rain")
    expect(committed.memory.lighting).toBe("night")
  })

  it("injects committed facts the narrator must describe", () => {
    const block = buildAuthoritativeFactsBlock({
      locationId: "loc_tide_observatory",
      locationLabel: "Tide Observatory",
      timeOfDay: "dusk",
      weather: "clear",
      lighting: "dusk",
      inventory: { gained: ["Salt glass bead"], lost: [] },
      questStep: "q_harbor_names_that_fade:trace_buyer",
      questObjective: "Confront the buyer at Maren Manor",
      interactedNpcId: "cael_maren",
      presentNpcIds: ["cael_maren"],
    })
    expect(block).toContain("AUTHORITATIVE TURN FACTS")
    expect(block).toContain("Tide Observatory")
    expect(block).toContain("Salt glass bead")
    expect(block).toContain("trace_buyer")
    expect(block).toContain("Do not invent travel, pickups, weather, lighting, or quest progress.")
  })

  it("advances the journal pin from committed quest progress before narration", () => {
    let memory = harborMemory()
    memory = settleAuthoredTurnOnSave(memory, {
      locationId: "loc_harbor_docks",
      turn: 1,
      presentNpcIds: ["ysra_venn", "orren_vale"],
      storyItemIds: [],
      lastChoiceText: "Give the register to Ysra and cast off",
    }).memory
    const pin = journalPinView({
      ...memory,
      trackedQuestId: "q_harbor_names_that_fade",
    })
    expect(pin.empty).toBe(false)
    expect(readQuestProgress(memory)[0]?.currentStepIds.length).toBeGreaterThan(0)
    expect(pin.nextObjective).toBeTruthy()
  })

  it("does not treat a quiet save as active combat", () => {
    expect(combatIsActive({})).toBe(false)
  })

  it("treats a registered Scene Stage encounter as active combat", () => {
    expect(
      combatIsActive({
        combat: {
          id: "enc-1",
          registered: true,
          ownerPlayerId: "p1",
          revision: 1,
          seed: "s",
          status: "active",
          round: 1,
          turnIndex: 0,
          order: ["p1", "e1"],
          fighters: [],
          playerDefending: false,
          lastRoll: null,
          lastFeedback: null,
          loot: [],
          gold: 0,
          xp: 0,
        },
      }),
    ).toBe(true)
  })

  it("keeps typed map sentences resolvable", () => {
    expect(resolveTypedTravelDestination("I set out for Tide Observatory.", "Harbor Docks")?.id).toBe(
      "loc_tide_observatory",
    )
  })

  it("wires the server action to commit state before the narrator", () => {
    const engine = fs.readFileSync("app/actions/game-engine-actions.ts", "utf8")
    const send = engine.slice(
      engine.indexOf("async function processPlayerAction"),
      engine.indexOf("export async function prepareGameStoryOpening"),
    )
    const commitAt = send.indexOf("commitExploreArrivalForTurn")
    const pipelineAt = send.indexOf("runStateFirstTurn")
    const narrateAt = send.indexOf("callDungeonMasterAI")
    expect(commitAt).toBeGreaterThan(-1)
    expect(pipelineAt).toBeGreaterThan(commitAt)
    expect(narrateAt).toBeGreaterThan(pipelineAt)
    expect(send).toMatch(/AUTHORITATIVE TURN FACTS|committed.promptBlock/)
    expect(send).toMatch(/await persistStoryMemoryAfterTurn/)
    expect(send).toMatch(/narrationRefusesTravel/)
    expect(engine).toMatch(/emitOpeningProse/)
    expect(engine).toMatch(/loadOpeningSnapshot/)
  })
})
