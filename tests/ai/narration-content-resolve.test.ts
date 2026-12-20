import { describe, expect, it } from "vitest"
import {
  EXPLICIT_TEXT_STATE_UNAVAILABLE_NOTICE,
  resolveNarrationContentContext,
} from "@/lib/ai/narration-content-resolve"
import { EMPTY_SITE_EXPLICIT_METRICS, EMPTY_TALE_BEAT_COUNTS } from "@/lib/ai/mature-cap"

describe("resolveNarrationContentContext", () => {
  it("forces closed-door for guests", () => {
    const ctx = resolveNarrationContentContext({
      isGuest: true,
      isAdult: true,
      accountMatureOptIn: true,
      hasRecordedMatureAttestation: true,
      sessionContentMode: "mature",
      everySeatAdult: true,
      actorAdult: true,
      craft: { heat: "explicit", violence: "visceral", tone: "romantasy", fadeToBlack: false },
      regionReq: { headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "TX" } },
      beatCounts: EMPTY_TALE_BEAT_COUNTS,
      siteMetrics: EMPTY_SITE_EXPLICIT_METRICS,
    })
    expect(ctx.contentMode).toBe("standard")
    expect(ctx.romanceHeat).toBe("closed-door")
  })

  it("caps explicit heat to steamy when runtime env LEGAL_GATE_EXPLICIT_ENABLED is unset", () => {
    const ctx = resolveNarrationContentContext({
      isGuest: false,
      isAdult: true,
      accountMatureOptIn: true,
      hasRecordedMatureAttestation: true,
      sessionContentMode: "mature",
      everySeatAdult: true,
      actorAdult: true,
      craft: { heat: "explicit", violence: "visceral", tone: "romantasy", fadeToBlack: false },
      regionReq: { headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "TX" } },
      beatCounts: EMPTY_TALE_BEAT_COUNTS,
      siteMetrics: EMPTY_SITE_EXPLICIT_METRICS,
    })
    expect(ctx.contentMode).toBe("mature")
    expect(ctx.romanceHeat).toBe("steamy")
    expect(ctx.heatNotice).toBeTruthy()
  })

  it("shows the state notice when IP region is blocklisted", () => {
    const ctx = resolveNarrationContentContext({
      isGuest: false,
      isAdult: true,
      accountMatureOptIn: true,
      hasRecordedMatureAttestation: true,
      sessionContentMode: "mature",
      everySeatAdult: true,
      actorAdult: true,
      craft: { heat: "explicit", violence: "visceral", tone: "romantasy", fadeToBlack: false },
      regionReq: { headers: { "x-vercel-ip-country": "US", "x-vercel-ip-country-region": "SD" } },
      beatCounts: EMPTY_TALE_BEAT_COUNTS,
      siteMetrics: EMPTY_SITE_EXPLICIT_METRICS,
    })
    expect(ctx.heatNotice).toBe(EXPLICIT_TEXT_STATE_UNAVAILABLE_NOTICE)
  })
})