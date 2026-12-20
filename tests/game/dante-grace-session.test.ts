// @vitest-environment jsdom
import fs from "node:fs"
import { describe, expect, it } from "vitest"
import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { portraitFallbackChain } from "@/components/bonds/cartoon-portrait"
import { emptyExploreInventory } from "@/lib/game/explore/inventory-client"
import { parseStoryBeat } from "@/lib/game/story-text/parse-beat"
import { blockToPlain } from "@/lib/game/story-text/parse-beat"
import { movementKeysBlocked } from "@/lib/game/typing-target"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("Dante and Grace session findings", () => {
  it("does not treat movement keys as typing unless a field has focus", () => {
    const input = document.createElement("textarea")
    document.body.append(input)
    input.focus()
    expect(movementKeysBlocked({ target: input })).toBe(true)
    input.remove()
    expect(movementKeysBlocked({ target: document.body })).toBe(false)
  })

  it("ignores movement keys on the classic board while the action box is focused", () => {
    const stage = read("components/explore/explore-stage.tsx")
    expect(stage).toMatch(/movementKeysBlocked/)
    const world = read("components/world2d/world-view-2d-inner.tsx")
    expect(world).toMatch(/movementKeysBlocked|isTypingTarget/)
    expect(read("components/explore/explore-board-mount.tsx")).not.toMatch(/composerFocused=\{false\}/)
  })

  it("shows the hero gold on the scene chip", () => {
    expect(emptyExploreInventory(100).goldGp).toBe(100)
    const mount = read("components/explore/explore-board-mount.tsx")
    expect(mount).toMatch(/playerGold/)
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/playerGold=\{currentPlayer\.gold\}/)
    const stage = read("components/explore/explore-stage.tsx")
    expect(stage).toMatch(/playerGold/)
  })

  it("keeps read-view actions on their own row and able to run", () => {
    const css = read("components/explore/explore.module.css")
    const readPanel = css.slice(css.indexOf(".readPanel {"), css.indexOf(".readPanel button"))
    expect(readPanel).not.toMatch(/position:\s*absolute/)
    expect(readPanel).not.toMatch(/inset:\s*0/)
    expect(css).toMatch(/data-view-mode="read"/)
    const playCss = read("components/game/play.module.css")
    expect(playCss).toMatch(/\.ink:has\(\[data-view-mode="read"\]\)/)
    expect(playCss).not.toMatch(/\.worldShell:has\(\[data-view-mode="read"\]\) \[aria-label="Approach"\]/)
    expect(read("components/explore/explore-stage.tsx")).toMatch(/onViewModeChange/)
    const board = read("components/game-board.tsx")
    expect(board).not.toMatch(/disabled=\{isSending \|\| isWaitingForRoll \|\| muted \|\| reading\}/)
  })

  it("gives mobile sheets a close control back to play", () => {
    const board = read("components/game-board.tsx")
    expect(board).toMatch(/Back to play/)
    expect(board).toMatch(/aria-label="Close panel"/)
  })

  it("opens Quests on the Story journal", () => {
    const preview = read("components/game/library-drawer-preview.tsx")
    expect(preview).not.toMatch(/tab === "quests" \|\| tab === "powers" \? "tools"/)
    expect(preview).toMatch(/quests/)
    const dock = read("components/game/play-bottom-dock.tsx")
    expect(dock).toMatch(/tab: "story", journalTab: "quests"/)
  })

  it("names the paused tale instead of an unexplained Tideglass pause", () => {
    const room = read("components/game-room.tsx")
    expect(room).not.toMatch(/Tideglass is paused/)
    expect(room).toMatch(/character_name|heroName|taleName/)
  })

  it("puts Inventory ahead of the keepsake shop in the bag", () => {
    const drawer = read("components/game/mobile-drawer-content.tsx")
    const inventory = drawer.slice(drawer.indexOf('value="inventory"'))
    expect(inventory.indexOf("<InventoryPanel")).toBeGreaterThan(-1)
    expect(inventory.indexOf("<InventoryPanel")).toBeLessThan(inventory.indexOf("<KeepsakesPanel"))
  })

  it("shows inspect feedback for crates and other hotspots", () => {
    const stage = read("components/explore/explore-stage.tsx")
    expect(stage).toMatch(/inspectText|closer look/)
    const world = read("components/world2d/world-view-2d-inner.tsx")
    expect(world).toMatch(/inspectText|closer look|inspectNote/)
    const css = read("components/explore/explore.module.css")
    const hiddenPad = css.slice(css.indexOf('.dpad[data-visible="false"]'))
    expect(hiddenPad).toMatch(/pointer-events:\s*none/)
  })

  it("drops stray pronoun tokens from narration", () => {
    const blocks = parseStoryBeat("The lamp gutters.\n\nhe\n\nSeraphine waits by the rail.\n\nHe draws the curtain.")
    const text = blocks.map(blockToPlain).join("\n")
    expect(text).toContain("The lamp gutters.")
    expect(text).toContain("Seraphine waits by the rail.")
    expect(text).toContain("He draws the curtain.")
    expect(text).not.toMatch(/(^|\n)he(\n|$)/)
  })

  it("does not request pronoun portrait files", () => {
    expect(boardPortraitSrc("he", "neutral")).toBe("")
    expect(boardPortraitSrc("He", "neutral")).toBe("")
    expect(portraitFallbackChain("he", "neutral")).toEqual([])
    expect(read("lib/art/eldoria-plates.ts")).toMatch(/isBlockedSpeakerName/)
  })

  it("leaves the guest cap unchanged", () => {
    expect(GUEST_TURN_CAP).toBe(4)
  })
})
