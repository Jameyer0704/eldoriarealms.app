import { afterEach, beforeEach, expect, it, vi } from "vitest"
import { resolveNarrationContentContext } from "@/lib/ai/narration-content-resolve"
import { isRegionEligibleForExplicit, isRegionEligibleForExplicitGeo } from "@/lib/ai/mature-region"
import { fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { isAtLeastAge, parseBirthday } from "@/lib/auth/calendar-age"
import { MATURE_MIN_AGE } from "@/lib/ai/content-mode"

const geo = (region: string, country = "US") => ({
  headers: { "x-vercel-ip-country": country, "x-vercel-ip-country-region": region },
})
const valid = {
  isGuest: false,
  actorAdult: true,
  everySeatAdult: true,
  isAdult: true,
  accountMatureOptIn: true,
  hasRecordedMatureAttestation: true,
  sessionContentMode: "mature",
  regionReq: geo("NY"),
  craft: { heat: "explicit", violence: "low", tone: "romantasy", fadeToBlack: false } as const,
  beatCounts: { rollingTotal: 9, rollingExplicit: 0, taleTotal: 9, taleExplicit: 0 },
  siteMetrics: {
    rolling30DayTotalTurns: 100,
    rolling30DayExplicitTurns: 0,
    calendarMonthTotalPageViews: 200,
    calendarMonthExplicitPageViews: 0,
  },
  pacing: {
    playerTurnNumber: 10,
    lastExplicitPlayerTurn: null,
    accountExplicitScenesUtcToday: 0,
    bondStage: "beloved",
  },
}
beforeEach(() => {
  vi.stubEnv("LEGAL_GATE_EXPLICIT_ENABLED", "true")
})
afterEach(() => vi.unstubAllEnvs())

it("checks the player's UTC birthday separately from the fiction age floor", () => {
  const now = new Date("2026-12-15T00:00:00Z")
  expect(isAtLeastAge(parseBirthday("2008-12-15", now)!, MATURE_MIN_AGE, now)).toBe(true)
  expect(isAtLeastAge(parseBirthday("2008-12-16", now)!, MATURE_MIN_AGE, now)).toBe(false)
  expect(parseBirthday("2007-02-29", now)).toBeNull()
})
it.each([
  { isGuest: true },
  { actorAdult: false },
  { isAdult: false },
  { everySeatAdult: false },
  { accountMatureOptIn: false },
  { hasRecordedMatureAttestation: false },
  { sessionContentMode: "standard" },
])("keeps ineligible narration PG-13 for %j", (override) => {
  expect(resolveNarrationContentContext({ ...valid, ...override })).toMatchObject({
    contentMode: "standard",
    romanceHeat: "closed-door",
  })
})
it.each([
  ["US", "ZZ"],
  ["US", "ON"],
  ["CA", "ON"],
  ["US", "SD"],
  ["US", "OH"],
  ["US", "IA"],
  ["US", ""],
])("rejects unknown or ineligible geo %s/%s in both paths", (country, region) => {
  expect(isRegionEligibleForExplicit(geo(region, country))).toBe(false)
  expect(isRegionEligibleForExplicitGeo({ country, region })).toBe(false)
})
it("honors a blocked billing state even with eligible IP", () => {
  expect(isRegionEligibleForExplicit({ ...geo("NY"), stripeBillingState: " oh " })).toBe(false)
})
it("respects a verified eligible context and a player's fade setting", () => {
  expect(resolveNarrationContentContext(valid).romanceHeat).toBe("explicit")
  expect(
    resolveNarrationContentContext({ ...valid, craft: { ...valid.craft, fadeToBlack: true } })
      .romanceHeat,
  ).toBe("closed-door")
})
it.each([
  undefined,
  { ...valid.pacing, playerTurnNumber: 5 },
  { ...valid.pacing, lastExplicitPlayerTurn: 1 },
  { ...valid.pacing, accountExplicitScenesUtcToday: 2 },
  { ...valid.pacing, bondStage: "stranger" },
  { ...valid.pacing, playerTurnNumber: NaN },
])("enforces pacing at the final narration decision %j", (pacing) => {
  expect(resolveNarrationContentContext({ ...valid, pacing }).romanceHeat).toBe("steamy")
})
it("requires both measurement windows and respects throttling", () => {
  for (const change of [
    { beatCounts: undefined },
    { siteMetrics: undefined },
    { siteMetrics: { ...valid.siteMetrics, rolling30DayExplicitTurns: 10 } },
    { beatCounts: { ...valid.beatCounts, taleExplicit: 3 } },
  ]) {
    expect(resolveNarrationContentContext({ ...valid, ...change }).romanceHeat).toBe("steamy")
  }
})
it("applies the published fictional age floor to romantic framing", () => {
  expect(fictionLimitViolation("A romance with a 20-year-old knight.")).toBe("minor-sexual")
  expect(fictionLimitViolation("A romance with a knight aged 19.")).toBe("minor-sexual")
  expect(fictionLimitViolation("A romance with a 21-year-old knight.")).toBeNull()
  expect(fictionLimitViolation("A 19-year-old knight enters the tournament.")).toBeNull()
})
