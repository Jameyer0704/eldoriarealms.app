import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { GUEST_TURN_CAP as SERVER_GUEST_TURN_CAP } from "@/lib/billing/guest-turns"
import { guestTurnCountLabel } from "@/lib/billing/guest-turn-cap"
import {
  guestAgeGateLimitCopy,
  guestCoachLimitCopy,
  guestHowToPlayLimitCopy,
  guestSavePromptLimitCopy,
} from "@/lib/game/guest-limit-copy"
import { COACH_MARKS } from "@/lib/game/coach-marks"
import { QUICK_REFERENCE } from "@/lib/game/quick-reference"
import { pricingFaqs } from "@/lib/pricing/faq"
import { faqGuide } from "@/lib/seo/faq-data"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("guest turn-limit copy", () => {
  it("keeps one client-safe cap of 4 and re-exports it from the server module", () => {
    expect(GUEST_TURN_CAP).toBe(4)
    expect(guestTurnCountLabel()).toBe(`${GUEST_TURN_CAP} turns`)
    expect(SERVER_GUEST_TURN_CAP).toBe(GUEST_TURN_CAP)
    expect(read("lib/billing/guest-turn-cap.ts")).not.toMatch(/server-only/)
    expect(read("lib/billing/guest-turns.ts")).toMatch(/guest-turn-cap/)
  })

  it("builds every owned guest-limit sentence from GUEST_TURN_CAP", () => {
    const sentences = [
      guestAgeGateLimitCopy(),
      guestCoachLimitCopy(),
      guestHowToPlayLimitCopy(),
      guestSavePromptLimitCopy(),
    ]
    for (const sentence of sentences) {
      expect(sentence).toContain(String(GUEST_TURN_CAP))
      expect(sentence).toMatch(/guest/i)
    }
    expect(COACH_MARKS.lobby.body).toContain(guestCoachLimitCopy())
    expect(QUICK_REFERENCE.flatMap((section) => section.paragraphs).join(" ")).toContain(
      guestHowToPlayLimitCopy(),
    )
    const faq = faqGuide()
      .flatMap((category) => category.entries)
      .map((entry) => entry.answer)
      .join("\n")
    expect(faq).toContain(`Guests get ${GUEST_TURN_CAP} turns`)
    const pricing = pricingFaqs()
      .map((item) => item.answer)
      .join("\n")
    expect(pricing).toContain(`Guests get ${GUEST_TURN_CAP} turns in total`)
  })

  it("imports the cap in owned UI copy and leaves legal files alone", () => {
    const owned = [
      "components/game/guest-age-gate.tsx",
      "components/game/guest-save-prompt.tsx",
      "lib/game/coach-marks.ts",
      "lib/game/quick-reference.ts",
      "lib/game/guest-limit-copy.ts",
      "lib/seo/faq-data.ts",
      "lib/seo/play-landings.ts",
      "lib/seo/organic-play-landings.ts",
      "lib/pricing/faq.ts",
    ]
    for (const rel of owned) {
      const src = read(rel)
      expect(src, rel).toMatch(/GUEST_TURN_CAP|guest-limit-copy|guest-turn-cap/)
      expect(src, rel).not.toMatch(/Guests (?:get|can play) 4 turns/)
      expect(src, rel).not.toMatch(/guest with 4 turns/)
    }
    expect(read("lib/legal/guest-consent-copy.ts")).not.toMatch(/guest-turn-cap/)
    expect(read("app/terms/page.tsx")).not.toMatch(/guest-turn-cap/)
    const lobby = read("components/game-lobby.tsx")
    expect(lobby).toMatch(/guestTurnCountLabel/)
    expect(lobby).toMatch(/guest-turn-cap/)
    expect(lobby).not.toMatch(/Guests get 4 turns/)
  })
})
