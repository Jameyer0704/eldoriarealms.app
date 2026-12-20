import { expect, it, vi } from "vitest"
import { releaseNarration } from "@/lib/ai/mature-prompt-guard"
import { buildDmStablePrefix } from "@/lib/ai/dm-context"
import { FICTION_SKIP_NARRATION } from "@/lib/ai/fiction-limits"

const pg = { contentMode: "standard", romanceHeat: "closed-door" } as const
const capped = { contentMode: "mature", romanceHeat: "steamy" } as const

it("never exposes a rejected prefix or its mechanical effects", () => {
  const send = vi.fn()
  const raw = ["The door opens. A roman", "ce with a 20-year-old knight.", " [GOLD_GAINED: 200]"].join(
    "",
  )
  expect(releaseNarration(raw, "Look around", capped, send)).toBe(FICTION_SKIP_NARRATION)
  expect(send.mock.calls).toEqual([[FICTION_SKIP_NARRATION]])
})
it("screens across the player's action and the reply", () => {
  expect(releaseNarration("A romance begins.", "The knight is aged 19.", pg)).toBe(
    FICTION_SKIP_NARRATION,
  )
})
it("keeps tags for the parser but sends only approved prose", () => {
  const send = vi.fn()
  const raw = "You reach the dock. [LOCATION: Harbor Docks]\n[CHOICES]\nAsk the fare"
  expect(releaseNarration(raw, "Travel", pg, send)).toBe(raw)
  expect(send.mock.calls[0][0].trim()).toBe("You reach the dock.")
})
it.each([pg, capped, { ...pg, romanceHeat: "explicit" as const }])(
  "does not exceed the verified ceiling %j",
  (ctx) => {
    const send = vi.fn()
    const safe = releaseNarration("An explicit sexual act. [LOCATION: Bar]", "Stay", ctx, send)
    expect(safe).toContain("fades to black")
    expect(send.mock.calls).toEqual([[safe]])
  },
)
it("keeps ordinary combat PG-13 and screens obvious gore", () => {
  expect(releaseNarration("The shield cracks.", "Block", pg)).toBe("The shield cracks.")
  expect(releaseNarration("Graphic dismemberment.", "Block", pg)).toContain("fades to black")
})
it("does not invite escalation beyond account or jurisdiction limits", () => {
  const prompt = buildDmStablePrefix({
    mature: true,
    romanceHeat: "explicit",
    regionReq: { headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "IA" } },
  })
  expect(prompt).toContain("STEAMY")
  expect(prompt).not.toMatch(/escalate to full explicit|CNC or graphic violence|never summarize/i)
  expect(buildDmStablePrefix({ mature: false, romanceHeat: "explicit" })).toContain("PG-13")
})
