import { describe, expect, it } from "vitest"
import { iconForStoryChoice } from "@/lib/ui/choice-icon"
import { MessageCircle, Swords } from "lucide-react"

describe("iconForStoryChoice", () => {
  it("maps combat-ish labels to Swords", () => {
    expect(iconForStoryChoice("Draw your sword and attack")).toBe(Swords)
  })

  it("maps talk-ish labels to MessageCircle", () => {
    expect(iconForStoryChoice("Ask the guard about the gate")).toBe(MessageCircle)
  })
})