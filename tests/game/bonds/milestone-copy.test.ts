import { describe, expect, it } from "vitest"
import { MILESTONE_BUTTONS, milestonePromptLabel } from "@/lib/game/bonds/milestone-copy"

describe("milestone copy", () => {
  it("uses public PG-13 strings", () => {
    const label = milestonePromptLabel("Ysra Venn")
    expect(label).toBe("A moment with Ysra Venn")
    expect(MILESTONE_BUTTONS.leanIn).toBe("Lean in")
    expect(MILESTONE_BUTTONS.notYet).toBe("Not yet")
    expect(MILESTONE_BUTTONS.friendship).toBe("Keep this a friendship")
    const blob = `${label} ${MILESTONE_BUTTONS.leanIn} ${MILESTONE_BUTTONS.notYet} ${MILESTONE_BUTTONS.friendship}`
    expect(blob).not.toMatch(/mature|nsfw|18\+|21\+/i)
  })
})