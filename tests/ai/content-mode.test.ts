import { describe, expect, it } from "vitest"
import {
  MATURE_MIN_AGE,
  buildContentGuidelines,
  isAtLeastAge,
  resolveEffectiveContentMode,
} from "@/lib/ai/content-mode"
import { applyContentGuidelines } from "@/lib/ai/provider"

describe("mature age gate", () => {
  const now = new Date("2026-12-04T15:00:00Z")

  it("treats a 21st birthday as old enough", () => {
    expect(MATURE_MIN_AGE).toBe(21)
    expect(isAtLeastAge(new Date("2005-12-04T00:00:00Z"), 21, now)).toBe(true)
  })

  it("rejects a player who is still 20", () => {
    expect(isAtLeastAge(new Date("2005-12-05T00:00:00Z"), 21, now)).toBe(false)
    expect(isAtLeastAge(new Date("2006-12-04T00:00:00Z"), 21, now)).toBe(false)
  })
})

describe("resolveEffectiveContentMode", () => {
  it("enables mature narration only for a mature session and an attested adult", () => {
    expect(resolveEffectiveContentMode({ sessionContentMode: "mature", isAdult: true })).toBe("mature")
    expect(resolveEffectiveContentMode({ sessionContentMode: "mature", isAdult: false })).toBe("standard")
    expect(resolveEffectiveContentMode({ sessionContentMode: "standard", isAdult: true })).toBe("standard")
    expect(resolveEffectiveContentMode({ sessionContentMode: null, isAdult: true })).toBe("standard")
  })
})

describe("buildContentGuidelines", () => {
  it("keeps standard mode non-explicit", () => {
    const text = buildContentGuidelines(false)
    expect(text).toMatch(/13\+/)
    expect(text).toMatch(/fades to black/i)
    expect(text).not.toMatch(/steamy romance/i)
    expect(text).not.toMatch(/do not fade to black/i)
  })

  it("makes mature mode an explicit consensual romance and forbids minors and non-consent", () => {
    const text = buildContentGuidelines(true)
    expect(text).toMatch(/protagonist/i)
    expect(text).toMatch(/steamy romance/i)
    expect(text).toMatch(/21 or older/)
    expect(text).toMatch(/enthusiastic, ongoing consent/i)
    expect(text).toMatch(/No minors/)
    expect(text).toMatch(/non-consent/i)
    expect(text).not.toMatch(/slave market/i)
    expect(text).toMatch(/Forbidden[\s\S]*trafficking/)
    expect(text).not.toMatch(/ASSUME CONSENT/)
  })
})

describe("applyContentGuidelines", () => {
  it("asks xAI to decline sexual content in standard mode", () => {
    const body = applyContentGuidelines(JSON.stringify({ model: "grok", messages: [] }), true)
    expect(JSON.parse(body).guidelines).toEqual([
      { type: "policy", category: "nsfw", behavior: "decline" },
    ])
  })

  it("leaves mature-mode requests on xAI's default policy", () => {
    const original = JSON.stringify({ model: "grok", messages: [{ role: "user", content: "hello" }] })
    expect(applyContentGuidelines(original, false)).toBe(original)
  })
})
