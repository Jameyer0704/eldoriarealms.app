import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { renderToStaticMarkup } from "react-dom/server"
import React from "react"
import { campaignCardDisplayTitle, ADVENTURE_CONTINUE_LABEL } from "@/lib/game/campaign-display"
import { composerDraftBlocksTravel } from "@/lib/game/composer-travel-guard"
import { buildChapterRecap } from "@/lib/game/chapter-recap"
import { formatPlainDiceSummary } from "@/lib/game/dice-summary"
import { pinEligibleD20Roll } from "@/lib/game/d20-banner-pin"
import { narrationBeatTitle } from "@/lib/game/narration-byline"
import { splitPlayerActionMessage } from "@/lib/game/player-action-line"
import { savedScene } from "@/lib/game/saved-scene"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { parseStoryBeat } from "@/lib/game/story-text"
import { blockToPlain } from "@/lib/game/story-text/parse-beat"
import { StoryDetail } from "@/components/story-text/story-detail"

describe("G3 quests chrome", () => {
  it("opens the Story drawer with journal quests, not Tools", () => {
    const dock = fs.readFileSync("components/game/play-bottom-dock.tsx", "utf8")
    expect(dock).toMatch(/tab: "story", journalTab: "quests"/)
    expect(dock).not.toMatch(/Quests[\s\S]*tab: "tools"/)
    expect(fs.readFileSync("lib/game/play-chrome-nav.ts", "utf8")).toContain("journal-quests")
  })
})

describe("G4 narration layout", () => {
  it("folds long beats into full paragraphs for expanded latest scenes", () => {
    const prose = "Salt air stings your lips. ".repeat(12).trim()
    const expanded = parseStoryBeat(prose).map((block) =>
      block.kind === "detail" ? ({ kind: "paragraph" as const, text: blockToPlain(block) }) : block,
    )
    expect(expanded[0]?.kind).toBe("paragraph")
    expect(expanded[0]?.kind === "paragraph" ? expanded[0].text : "").toContain("Salt air")
    const html = renderToStaticMarkup(
      React.createElement(StoryDetail, {
        summary: "Salt air stings your lips.",
        body: prose,
        defaultOpen: true,
      }),
    )
    expect(html).not.toContain("Show more")
  })
})

describe("G5 recap and scene location", () => {
  it("grounds recap location in the session player row and log, not a template scene", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    memory.scene.where = "Llerivalen — the Sunken Court"
    ;(memory as { world: { currentLocationId: string } }).world = { currentLocationId: "loc_tide_observatory" }
    const recap = buildChapterRecap({
      memory,
      players: [{ id: "p1", character_name: "Elarìel", location: "Lantern Quay" }],
      events: [
        {
          event_type: "narration",
          message: "The lamp room at Tide Observatory smells of oil.",
          player_id: null,
        },
      ],
      focusPlayerId: "p1",
    })
    expect(recap.where.toLowerCase()).toMatch(/harbor docks|lantern quay|tide observatory/)
    expect(recap.where).not.toContain("Sunken Court")
  })

  it("savedScene follows confirmed player location for solo projection", () => {
    const memory = createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" })
    memory.scene.where = "Harbor Docks"
    const projected = savedScene(memory, "Tide Observatory", 1)
    expect(projected.scene.where).toContain("Tide Observatory")
  })
})

describe("G6 composer travel guard", () => {
  it("does not block travel when the draft is only a failed-send retry", () => {
    expect(composerDraftBlocksTravel("look around the dock", "look around the dock")).toBe(false)
    expect(composerDraftBlocksTravel("fresh draft", "failed other")).toBe(true)
    expect(composerDraftBlocksTravel("", "x")).toBe(false)
  })

  it("clears transport failures without restoring localStorage drafts", () => {
    const board = fs.readFileSync("components/game-board.tsx", "utf8")
    expect(board).toMatch(/isTransportTurnFailure\(message\)[\s\S]*clearComposerDraft/)
    expect(board).toMatch(/composerDraftBlocksTravel/)
  })
})

describe("G7 player action markdown", () => {
  it("splits **Name:** prefixes for rendering", () => {
    const parts = splitPlayerActionMessage("**Elarìel:** I study the chart.")
    expect(parts.speaker).toBe("Elarìel")
    expect(parts.body).toBe("I study the chart.")
  })
})

describe("G8 dice log and banner pin", () => {
  it("writes grammatical roll lines with skill names", () => {
    const line = formatPlainDiceSummary({
      dice: "d20",
      results: [11],
      modifier: 6,
      total: 17,
      purpose: "hiding",
      success: true,
    })
    expect(line).toBe("You rolled 11 + 6 = 17 for Stealth · Success")
  })

  it("keeps the d20 card through the result narration and clears on the next player turn", () => {
    const roll = {
      dice: "d20",
      results: [11],
      modifier: 6,
      total: 17,
      purpose: "Stealth",
      success: true,
    }
    const pinned = pinEligibleD20Roll([
      { event_type: "dice_roll", dice_data: roll },
    ])
    expect(pinned).toEqual(roll)
    const throughResult = pinEligibleD20Roll([
      { event_type: "dice_roll", dice_data: roll },
      { event_type: "narration", dice_data: null },
    ])
    expect(throughResult).toEqual(roll)
    const cleared = pinEligibleD20Roll([
      { event_type: "dice_roll", dice_data: roll },
      { event_type: "narration", dice_data: null },
      { event_type: "player_action", dice_data: null },
    ])
    expect(cleared).toBeNull()
  })
})

describe("G9 adventure library titles", () => {
  it("shows hero and scenario instead of generic Eldoria", () => {
    const title = campaignCardDisplayTitle({
      name: "Eldoria",
      characterName: "Elarìel",
      scenarioLabel: "The Sunken Court",
    })
    expect(title).toBe("Elarìel · The Sunken Court")
    expect(ADVENTURE_CONTINUE_LABEL).toBe("Continue")
    expect(fs.readFileSync("components/game/campaign-library.tsx", "utf8")).toContain(
      "ADVENTURE_CONTINUE_LABEL",
    )
  })
})

describe("G10 narration beat titles", () => {
  it("uses scene or speaker context instead of The Story", () => {
    expect(
      narrationBeatTitle("The doors groan. No one speaks.", "Salt Archive"),
    ).toBe("Salt Archive")
    expect(narrationBeatTitle('**Orren Vale** murmured, "Watch the tide."', null)).toBe(
      "Orren Vale",
    )
    expect(narrationBeatTitle("A quiet moment.", null)).toBeNull()
  })
})