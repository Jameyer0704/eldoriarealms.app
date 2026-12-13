import { describe, expect, it } from "vitest"
import { QUOTE_PRIVATE_NOTE, quoteShareState, quoteShareText } from "@/lib/game/quote-share"

describe("quote share", () => {
  it("shares a story-safe page and refuses an explicit campaign page", () => {
    expect(
      quoteShareState({ contentMode: "standard", excerpt: "She kissed his hand by the river." }),
    ).toBe("public")
    expect(quoteShareState({ contentMode: "mature", excerpt: "The road was quiet." })).toBe("private")
    expect(quoteShareState({ contentMode: "standard", excerpt: "A peacock crossed the courtyard." })).toBe("public")
    expect(quoteShareState({ contentMode: "standard", excerpt: "He whispered cock into her ear." })).toBe("private")
  })

  it("builds share text without a private note leaking into the public string", () => {
    expect(
      quoteShareText({
        excerpt: "The lantern caught the rain.",
        scene: "Rivervale",
        url: "https://eldoria.app/invite/pi_example",
      }),
    ).toBe('"The lantern caught the rain."\n— Rivervale\nhttps://eldoria.app/invite/pi_example')
    expect(quoteShareText({ excerpt: "Hello", scene: "  ", url: "https://eldoria.app/" })).toContain("— Eldoria")
    expect(QUOTE_PRIVATE_NOTE).toBe(
      "This page stays in your journal. Public cards are for scenes you would read aloud.",
    )
    expect(QUOTE_PRIVATE_NOTE).not.toMatch(/mature|nsfw|21\+|18\+/)
  })
})