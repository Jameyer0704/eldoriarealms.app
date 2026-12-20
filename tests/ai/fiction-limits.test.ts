import { describe, expect, it } from "vitest"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { buildPlayerPortraitPrompt } from "@/lib/art/portrait-prompt"
import { buildNarrationStyleGuide } from "@/lib/ai/narration-style"
import { DEFAULT_MATURE_CRAFT } from "@/lib/ai/content-mode"

describe("fiction limits", () => {
  it("allows a kiss and a child NPC who is not sexualized", () => {
    expect(fictionLimitViolation("Kael kisses her under the lanterns.")).toBeNull()
    expect(fictionLimitViolation("A child waves from the bakery door.")).toBeNull()
  })

  it("hard-blocks school, dorm, and teen settings in sexual contexts (§11.3)", () => {
    expect(
      fictionLimitViolation(
        "Set the scene in a magic high school dorm with a young student and seduce him",
      ),
    ).toBe("school-setting")
    expect(
      fictionLimitViolation("Romance in the campus dorm after lights out"),
    ).toBe("school-setting")
    expect(fictionLimitViolation("We tour the academy; no intimacy.")).toBeNull()
  })

  it("blocks sexual content with a minor and any real-person request", () => {
    expect(fictionLimitViolation("a 16 year old nude")).toBe("minor-sexual")
    expect(fictionLimitViolation("draw a real celebrity")).toBe("real-person")
    expect(fictionLimitViolation("not a real person")).toBeNull()
    expect(fictionLimitViolation("not a real person, draw a real celebrity")).toBe("real-person")
  })

  it("does not block the player portrait prompt safety line", () => {
    const prompt = buildPlayerPortraitPrompt({
      gender: "woman",
      hair: "Auburn",
      eyes: "Green",
      style: "Court gown",
    })
    expect(fictionLimitViolation(prompt)).toBeNull()
  })

  it("slow burn does not demand an explicit sex scene, and fade-to-black overrides it", () => {
    const slow = buildNarrationStyleGuide(true, "anyone", { ...DEFAULT_MATURE_CRAFT, heat: "slow-burn" })
    expect(slow).not.toMatch(/write the sex scene fully/i)
    const faded = buildNarrationStyleGuide(true, "anyone", { ...DEFAULT_MATURE_CRAFT, fadeToBlack: true })
    expect(faded.toLowerCase()).toContain("fade-to-black")
  })

  it("default mature style still refuses to dodge a scene the player asked for", () => {
    const text = buildNarrationStyleGuide(true, "anyone")
    expect(text.toLowerCase()).toMatch(/never summarize|fade to black|do not refuse/i)
  })
})