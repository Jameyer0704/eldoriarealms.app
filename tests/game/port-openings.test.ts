import { describe, expect, it } from "vitest"
import { openingWordCount, portOpenings, type HarborPort } from "@/lib/game/port-openings"

const PORTS: HarborPort[] = ["quay", "tower", "garden", "tavern"]
const BANNED = /Rivervale|Tarnished Flagon|Hollow Crown/i

function prose(opening: (typeof portOpenings)[HarborPort]) {
  return `${opening.scene} ${opening.dialogue}`
}

describe("port openings", () => {
  it.each(PORTS)("authored opening for %s meets Harbor spec", (port) => {
    const opening = portOpenings[port]
    const text = prose(opening)
    const count = openingWordCount(opening)
    expect(count).toBeGreaterThanOrEqual(70)
    expect(count).toBeLessThanOrEqual(110)
    expect(text).toMatch(/\byou\b/i)
    expect(opening.dialogue).toMatch(/^"/)
    expect(opening.scene).not.toMatch(/"[^"]+"/)
    expect(text).toContain(opening.companion)
    expect(new Set(opening.ideas).size).toBe(3)
    expect(text).not.toMatch(BANNED)
    for (const idea of opening.ideas) {
      expect(idea.split(/\s+/).length).toBeLessThanOrEqual(6)
    }
  })

  it("names Harbor Docks on the quay opening", () => {
    expect(portOpenings.quay.scene).toContain("Harbor Docks")
  })
})