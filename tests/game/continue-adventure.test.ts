import { describe, expect, it } from "vitest"
import { buildContinueAdventureView } from "@/lib/game/continue-adventure"

const base = {
  session: { id: "s1", name: "Solo Adventure", status: "playing" },
  characterName: "Mira",
  location: "Frosthold",
  portraitUrl: null,
  portraitAssetKey: "archetype.wanderer",
  questTitle: "Uncover the Hollow Crown",
  turnCount: 4,
  streak: 2,
}

describe("buildContinueAdventureView", () => {
  it("hides a finished game and a nameless hero", () => {
    expect(buildContinueAdventureView({ ...base, session: { ...base.session, status: "finished" } })).toBeNull()
    expect(buildContinueAdventureView({ ...base, characterName: "  " })).toBeNull()
  })

  it("uses the character name, location, quest, turns, and streak", () => {
    expect(buildContinueAdventureView(base)).toEqual({
      sessionId: "s1",
      sessionName: "Solo Adventure",
      characterName: "Mira",
      location: "Frosthold",
      portraitUrl: null,
      portraitAssetKey: "archetype.wanderer",
      questTitle: "Uncover the Hollow Crown",
      turnCount: 4,
      streak: 2,
      returnLine: null,
    })
  })

  it("prefers a painted portrait url and falls back to Rivervale", () => {
    const view = buildContinueAdventureView({
      ...base,
      location: " ",
      portraitUrl: "https://cdn.example/hero.webp",
      portraitAssetKey: "archetype.knight",
      turnCount: -3,
      streak: 1.9,
    })
    expect(view?.location).toBe("Rivervale")
    expect(view?.portraitUrl).toBe("https://cdn.example/hero.webp")
    expect(view?.portraitAssetKey).toBeNull()
    expect(view?.turnCount).toBe(0)
    expect(view?.streak).toBe(1)
  })
})