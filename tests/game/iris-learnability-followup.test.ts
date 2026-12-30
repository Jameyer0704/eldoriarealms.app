import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { guestTurnMeterLabel, optimisticGuestTurnsUsed } from "@/lib/game/guest-turn-meter"
import { GOLD_UNIT_TIP, formatGoldLabel } from "@/lib/game/gold-label"
import { stripStoryMarkdown } from "@/lib/game/story-markdown"
import { canonicalSpeakerName, isBlockedSpeakerName } from "@/lib/game/speaker-guard"
import { parseStoryBeat } from "@/lib/game/story-text"
import { detectSpeakingNpcName } from "@/lib/game/scene-location"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Iris follow-up: guest meter", () => {
  it("shows used out of the guest cap and advances when a turn is sent", () => {
    expect(guestTurnMeterLabel({ isGuest: true, used: 0, limit: 12 })).toBe(`0 / ${GUEST_TURN_CAP} guest turns`)
    expect(optimisticGuestTurnsUsed(0)).toBe(1)
    expect(optimisticGuestTurnsUsed(GUEST_TURN_CAP)).toBe(GUEST_TURN_CAP)
    expect(guestTurnMeterLabel({ isGuest: true, used: optimisticGuestTurnsUsed(0), limit: 12 })).toBe(
      `1 / ${GUEST_TURN_CAP} guest turns`,
    )

    const board = read("components/game-board.tsx")
    const room = read("components/game-room.tsx")
    expect(board).toMatch(/onGuestTurnSent/)
    expect(board).toMatch(/onGuestTurnSent\?\.\(\)/)
    expect(room).toMatch(/onGuestTurnSent=\{isGuest \? bumpGuestTurns : undefined\}/)
    expect(room).toMatch(/optimisticGuestTurnsUsed/)
  })
})

describe("Iris follow-up: gold", () => {
  it("uses one gold label and explains the unit on the Hero sheet", () => {
    expect(formatGoldLabel(40)).toBe("40 gold")
    expect(formatGoldLabel(100)).toBe("100 gold")
    expect(GOLD_UNIT_TIP).toMatch(/gold/i)
    expect(GOLD_UNIT_TIP).toMatch(/gp/i)

    const hero = read("components/hud/character-panel.tsx")
    expect(hero).toMatch(/formatGoldLabel\(player\.gold\)/)
    expect(hero).toMatch(/GOLD_UNIT_TIP/)
    expect(hero).not.toMatch(/\{player\.gold\} gp/)

    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/formatGoldLabel\(gold\)/)
    expect(header).not.toMatch(/\$\{gold\}g/)

    const inventory = read("components/hud/inventory-panel.tsx")
    expect(inventory).toMatch(/formatGoldLabel\(gold\)/)

    const explore = read("components/explore/inventory/explore-inventory-bar.tsx")
    expect(explore).toMatch(/formatGoldLabel\(goldGp\)/)
  })
})

describe("Iris follow-up: Bonds, Spells, Drop", () => {
  it("explains Bonds, gives a Spells reason, and keeps Drop confirmation", () => {
    const header = read("components/game/game-header.tsx")
    expect(header).toMatch(/title="Bonds show how companions feel about you\."/)

    const bonds = read("components/bonds/bonds-panel.tsx")
    expect(bonds).toMatch(/Bonds show how companions feel about you\./)

    const sidebar = read("components/game/game-sidebar.tsx")
    expect(sidebar).toMatch(/No spells known yet/)
    expect(sidebar).toMatch(/scroll-area-viewport\]>div\]:!block/)
    const trophies = read("components/hud/milestones-strip.tsx")
    expect(trophies).not.toMatch(/sm:flex/)
    const drawer = read("components/game/mobile-drawer-content.tsx")
    expect(drawer).toMatch(/No spells known yet/)

    const drop = read("components/hud/drop-item-button.tsx")
    expect(drop).toMatch(/Drop \{item\.item_name\}\?/)
    expect(drop).toMatch(/Keep item/)
  })
})

describe("Iris follow-up: streamed markdown", () => {
  it("strips raw asterisks from streamed narration", () => {
    expect(stripStoryMarkdown("The lantern *flickers* over the quay.")).toBe(
      "The lantern flickers over the quay.",
    )
    expect(stripStoryMarkdown("A torn * scrap")).toBe("A torn  scrap")
    expect(stripStoryMarkdown("**Ysra** waits.")).toBe("Ysra waits.")

    const stream = read("components/motion/streaming-ink-text.tsx")
    expect(stream).toMatch(/stripStoryMarkdown/)
    const paragraph = read("components/story-text/story-paragraph.tsx")
    expect(paragraph).toMatch(/stripStoryMarkdown|formatInline/)
  })
})

describe("Iris follow-up: speaker chip leak", () => {
  it("does not turn a pronoun action label into a speaker chip", () => {
    expect(isBlockedSpeakerName("S – she")).toBe(true)
    expect(isBlockedSpeakerName("she: Ask")).toBe(true)
    expect(canonicalSpeakerName("S – she")).toBeNull()
    expect(detectSpeakingNpcName('S – she: "Ask"')).toBeNull()
    expect(detectSpeakingNpcName('she: Ask')).toBeNull()

    const blocks = parseStoryBeat('S – she: "Ask"')
    expect(blocks[0]).toMatchObject({ kind: "dialogue", speaker: null, text: "Ask" })
    expect(canonicalSpeakerName("Seraphine")).toBe("Seraphine")
  })
})
