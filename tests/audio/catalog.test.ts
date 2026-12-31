import { describe, expect, it } from "vitest"
import {
  AUDIO_EVENTS,
  FIRST_LOAD_CLIP_IDS,
  LOCATION_AUDIO,
  MOODS,
  SURFACES,
  clipById,
  clipsForEvent,
  resolveLocationId,
  resolveMood,
} from "@/lib/audio/catalog"

describe("game audio catalog", () => {
  it("covers look A moods, surfaces, and authored locations", () => {
    expect(MOODS).toEqual(["explore", "tense", "combat", "romance", "victory"])
    expect(SURFACES).toEqual(["wood", "cobble", "dirt"])
    expect(resolveLocationId("loc-harbor-docks")).toBe("loc-harbor-docks")
    expect(resolveLocationId("harbor")).toBe("loc-harbor-docks")
    expect(resolveLocationId("loc-salt-market")).toBe("loc-salt-market")
    expect(resolveLocationId("loc-lantern-lark")).toBe("loc-lantern-lark")
    expect(resolveLocationId("loc-salt-archive")).toBe("loc-salt-archive")
    expect(resolveLocationId("loc-maren-manor")).toBe("loc-maren-manor")
    expect(resolveLocationId("loc-tide-observatory")).toBe("loc-tide-observatory")
    expect(resolveMood("COMBAT")).toBe("combat")
    expect(LOCATION_AUDIO["loc-harbor-docks"].ambient).toEqual(["harbor-water", "harbor-gulls"])
    expect(LOCATION_AUDIO["loc-salt-market"].ambient).toEqual(["market-crowd"])
    expect(LOCATION_AUDIO["loc-lantern-lark"].ambient).toEqual(["tavern-chatter", "tavern-fire"])
    expect(LOCATION_AUDIO["loc-salt-archive"].ambient).toEqual(["archive-hush"])
    expect(LOCATION_AUDIO["loc-maren-manor"].ambient).toEqual(["manor-rain"])
    expect(LOCATION_AUDIO["loc-tide-observatory"].ambient).toEqual(["observatory-wind"])
  })

  it("maps the public event names other workstreams will emit", () => {
    expect(AUDIO_EVENTS).toEqual(
      expect.arrayContaining([
        "ui:page",
        "ui:parchment",
        "ui:click",
        "ui:choice",
        "ui:dice",
        "ui:gold",
        "ui:quest",
        "combat:hit",
        "combat:bow",
        "combat:spell",
        "combat:block",
        "combat:hurt",
        "combat:death",
        "combat:victory",
        "footstep:wood",
        "footstep:cobble",
        "footstep:dirt",
        "world:location",
        "world:mood",
      ]),
    )
    expect(clipsForEvent("combat:hit").length).toBeGreaterThan(0)
    expect(clipsForEvent("ui:click")[0]?.id).toBe("ui-click")
    expect(clipById("ui-click")?.bus).toBe("sfx")
    expect(clipById("music-explore-harbor")?.bus).toBe("music")
    expect(clipById("harbor-water")?.loop).toBe(true)
  })

  it("keeps the first-load clip set small and explicit", () => {
    expect(FIRST_LOAD_CLIP_IDS).toContain("music-explore-harbor")
    expect(FIRST_LOAD_CLIP_IDS).toContain("ui-click")
    expect(FIRST_LOAD_CLIP_IDS).toContain("harbor-water")
    expect(FIRST_LOAD_CLIP_IDS).not.toContain("music-combat")
    expect(FIRST_LOAD_CLIP_IDS).not.toContain("manor-rain")
  })
})
