import { describe, expect, it } from "vitest"
import fs from "node:fs"
import { encodeNarrationMessage, ensurePlayableChoices, playableNarration } from "@/lib/game/dm-choices"
import {
  COMBAT_QUICK_ACTIONS,
  EXPLORATION_QUICK_ACTIONS,
  expandQuickAction,
} from "@/lib/game/quick-actions"

describe("quick actions", () => {
  it("expands short labels into first-person action phrases", () => {
    expect(expandQuickAction("Look around")).toBe(
      "I look around carefully, taking in the scene.",
    )
    expect(expandQuickAction("Look around the scene")).toBe(
      "I look around carefully, taking in the scene.",
    )
    expect(expandQuickAction("Ask a direct question")).toMatch(/^I ask /)
    expect(expandQuickAction("Wait and watch")).toMatch(/^I wait /)
    expect(expandQuickAction("Step closer")).toMatch(/^I step closer/)
    expect(expandQuickAction("Search area")).toMatch(/^I search /)
    expect(expandQuickAction("Talk")).toMatch(/^I /)
    expect(expandQuickAction("I already typed this.")).toBe("I already typed this.")
  })

  it("never sends a bare label from the shared definitions", () => {
    for (const action of [...EXPLORATION_QUICK_ACTIONS, ...COMBAT_QUICK_ACTIONS]) {
      expect(action.phrase).not.toBe(action.label)
      expect(action.phrase.length).toBeGreaterThan(action.label.length)
      expect(expandQuickAction(action.label)).toBe(action.phrase)
    }
    const ui = fs.readFileSync("components/hud/quick-actions.tsx", "utf8")
    expect(ui).toMatch(/EXPLORATION_QUICK_ACTIONS|expandQuickAction/)
    expect(ui).toMatch(/onAction\(action\.phrase\)|onAction\(expandQuickAction/)
  })

  it("pads missing story choices with action phrases, not menu labels", () => {
    const padded = ensurePlayableChoices([])
    expect(padded.length).toBeGreaterThanOrEqual(2)
    for (const choice of padded) {
      expect(choice).not.toMatch(/^(Look around the scene|Ask a direct question|Wait and watch|Step closer)$/)
      expect(choice).toMatch(/^I /)
    }
  })

  it("expands saved suggestion labels before the play board sends them", () => {
    const stored = encodeNarrationMessage("The quay is quiet.", [
      "Ask a direct question",
      "heart: Look around the scene",
      "Wait and watch",
    ])
    expect(playableNarration(stored).choices).toEqual([
      "I ask a direct question about what I just saw.",
      "heart: I look around carefully, taking in the scene.",
      "I wait and watch what happens next.",
    ])
  })
})
