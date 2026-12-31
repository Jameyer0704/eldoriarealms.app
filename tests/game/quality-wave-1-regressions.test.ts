import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { eldoriaLocationPlatePath, eldoriaPortraitPath } from "@/lib/art/eldoria-plates"
import { lockedTravelMessage } from "@/lib/game/explore/travel-lock-message"
import { buildQuickGlance } from "@/lib/game/quick-glance"

const ROOT = process.cwd()

describe("quality-wave-1 regressions", () => {
  it("routes cartoon-only cast portraits (Nerissa Solis) to /assets/cartoon/portraits without 404", () => {
    expect(eldoriaPortraitPath("nerissa-solis", "neutral")).toBe(
      "/assets/cartoon/portraits/portrait-nerissa-solis-neutral.webp",
    )
    expect(eldoriaPortraitPath("orren-hale", "neutral")).toBe(
      "/images/eldoria/portraits/portrait-orren-hale-neutral.webp",
    )
  })

  it("falls back unshipped location plates (lantern-bridge) to an existing shipped plate", () => {
    expect(eldoriaLocationPlatePath("loc_lantern_bridge", "night")).toBe(
      "/images/eldoria/locations/location-harbor-docks-night.webp",
    )
    expect(eldoriaLocationPlatePath("loc_salt_market", "night")).toBe(
      "/images/eldoria/locations/location-salt-market-night.webp",
    )
  })

  it("names Rivervale when the Chapter 2 road lock triggers on loc_lantern_bridge", () => {
    expect(lockedTravelMessage("loc_lantern_bridge", "Requires Chapter 2")).toBe(
      "The road to Rivervale opens after you finish Chapter 2.",
    )
  })

  it("deduplicates quick-glance items with the same display label", () => {
    const model = buildQuickGlance({
      memory: null,
      items: [
        { id: "i1", item_name: "Dagger", quantity: 1, is_equipped: true, item_type: "weapon" },
        { id: "i2", item_name: "Dagger", quantity: 1, is_equipped: false, item_type: "weapon" },
        { id: "i3", item_name: "Healing Potion", quantity: 2, is_equipped: false, item_type: "potion" },
      ],
      spells: [],
    })
    expect(model.actions.map((a) => a.label)).toEqual(["Dagger", "Healing Potion"])
  })

  it("keeps mobile DialoguePanel fixed above the story sheet and passes portraitSrc without internal Explore talk copy", () => {
    const panel = readFileSync(join(ROOT, "components/world2d/dialogue-panel.tsx"), "utf8")
    expect(panel).toContain("z-[60]")
    expect(panel).toContain("fixed bottom-[calc(4.5rem+env(safe-area-inset-bottom,0px))]")

    const mount = readFileSync(join(ROOT, "components/explore/explore-board-mount.tsx"), "utf8")
    expect(mount).not.toContain('"Explore talk"')
    expect(mount).toContain("portraitSrc={authoredTalk?.context.npcId ? boardPortraitSrc(authoredTalk.context.npcId)")
  })

  it("renders MapLegend only once in RegionMapView and clears failedAction on EXPLORE_REFUSED", () => {
    const regionMap = readFileSync(join(ROOT, "components/explore/map/region-map-view.tsx"), "utf8")
    expect(regionMap.split("<MapLegend />").length - 1).toBe(1)

    const board = readFileSync(join(ROOT, "components/game-board.tsx"), "utf8")
    expect(board).toContain('if (message === "EXPLORE_REFUSED" || message.startsWith("EXPLORE_REFUSED:")) {\n        releaseFailedDraft()')
  })
})
