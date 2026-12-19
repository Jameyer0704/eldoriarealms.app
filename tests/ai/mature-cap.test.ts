import { describe, expect, it } from "vitest"
import {
  EXPLICIT_NARRATION_BEAT_RATIO_CAP,
  SITE_EXPLICIT_PAGEVIEW_THROTTLE_RATIO,
  SITE_EXPLICIT_TURN_THROTTLE_RATIO,
  applyExplicitBeatCap,
  evaluateSiteExplicitCaps,
  evaluateSiteExplicitPageViewCap,
  evaluateSiteExplicitTurnCap,
  explicitBeatCapExceeded,
  siteExplicitPageViewShare,
  siteExplicitOpsAlertEvents,
  siteExplicitThrottleActive,
  siteExplicitTurnShare,
  MATURE_EXPLICIT_SHARE_WARNING_EVENT,
  perTaleExplicitCooldownBlocked,
} from "@/lib/ai/mature-cap"

describe("explicit beat cap", () => {
  it("uses a one-third per-tale ratio cap", () => {
    expect(EXPLICIT_NARRATION_BEAT_RATIO_CAP).toBeCloseTo(1 / 3)
  })

  it("allows explicit when ratios stay at or below one third", () => {
    expect(
      applyExplicitBeatCap("explicit", {
        rollingTotal: 8,
        rollingExplicit: 2,
        taleTotal: 8,
        taleExplicit: 2,
      }),
    ).toBe("explicit")
    expect(
      explicitBeatCapExceeded({
        rollingTotal: 8,
        rollingExplicit: 2,
        taleTotal: 8,
        taleExplicit: 2,
      }),
    ).toBe(false)
  })

  it("downshifts to steamy when either per-tale window would exceed one third", () => {
    const counts = {
      rollingTotal: 5,
      rollingExplicit: 2,
      taleTotal: 20,
      taleExplicit: 5,
    }
    expect(explicitBeatCapExceeded(counts)).toBe(true)
    expect(applyExplicitBeatCap("explicit", counts)).toBe("steamy")
  })

  it("does not cap non-explicit heat levels", () => {
    expect(
      applyExplicitBeatCap("steamy", {
        rollingTotal: 99,
        rollingExplicit: 99,
        taleTotal: 99,
        taleExplicit: 99,
      }),
    ).toBe("steamy")
  })
})

describe("site-wide explicit caps (rolling 30d turns + monthly page views)", () => {
  it("uses 8% alert and 10% throttle thresholds", () => {
    expect(SITE_EXPLICIT_TURN_THROTTLE_RATIO).toBe(0.1)
    expect(SITE_EXPLICIT_PAGEVIEW_THROTTLE_RATIO).toBe(0.1)
  })

  it("alerts at 8% and throttles at 10% for turns", () => {
    expect(evaluateSiteExplicitTurnCap({
      rolling30DayTotalTurns: 100,
      rolling30DayExplicitTurns: 7,
      calendarMonthTotalPageViews: 0,
      calendarMonthExplicitPageViews: 0,
    })).toBe("ok")
    expect(evaluateSiteExplicitTurnCap({
      rolling30DayTotalTurns: 100,
      rolling30DayExplicitTurns: 8,
      calendarMonthTotalPageViews: 0,
      calendarMonthExplicitPageViews: 0,
    })).toBe("alert")
    expect(evaluateSiteExplicitTurnCap({
      rolling30DayTotalTurns: 100,
      rolling30DayExplicitTurns: 10,
      calendarMonthTotalPageViews: 0,
      calendarMonthExplicitPageViews: 0,
    })).toBe("throttle")
    expect(siteExplicitTurnShare({
      rolling30DayTotalTurns: 200,
      rolling30DayExplicitTurns: 16,
      calendarMonthTotalPageViews: 0,
      calendarMonthExplicitPageViews: 0,
    })).toBeCloseTo(0.08)
  })

  it("alerts and throttles page views independently", () => {
    expect(evaluateSiteExplicitPageViewCap({
      rolling30DayTotalTurns: 0,
      rolling30DayExplicitTurns: 0,
      calendarMonthTotalPageViews: 50,
      calendarMonthExplicitPageViews: 5,
    })).toBe("throttle")
    expect(siteExplicitPageViewShare({
      rolling30DayTotalTurns: 0,
      rolling30DayExplicitTurns: 0,
      calendarMonthTotalPageViews: 100,
      calendarMonthExplicitPageViews: 9,
    })).toBeCloseTo(0.09)
    expect(
      evaluateSiteExplicitCaps({
        rolling30DayTotalTurns: 0,
        rolling30DayExplicitTurns: 0,
        calendarMonthTotalPageViews: 100,
        calendarMonthExplicitPageViews: 9,
      }).pageViews,
    ).toBe("alert")
  })

  it("emits mature_explicit_share_warning at 8.1% share", () => {
    const metrics = {
      rolling30DayTotalTurns: 1000,
      rolling30DayExplicitTurns: 81,
      calendarMonthTotalPageViews: 0,
      calendarMonthExplicitPageViews: 0,
    }
    expect(siteExplicitTurnShare(metrics)).toBeCloseTo(0.081)
    expect(siteExplicitOpsAlertEvents(metrics)).toEqual([
      MATURE_EXPLICIT_SHARE_WARNING_EVENT,
    ])
  })

  it("downshifts explicit heat when site throttle is active", () => {
    expect(
      siteExplicitThrottleActive({
        rolling30DayTotalTurns: 100,
        rolling30DayExplicitTurns: 10,
        calendarMonthTotalPageViews: 0,
        calendarMonthExplicitPageViews: 0,
      }),
    ).toBe(true)
    expect(
      applyExplicitBeatCap(
        "explicit",
        { rollingTotal: 0, rollingExplicit: 0, taleTotal: 0, taleExplicit: 0 },
        {
          rolling30DayTotalTurns: 100,
          rolling30DayExplicitTurns: 10,
          calendarMonthTotalPageViews: 0,
          calendarMonthExplicitPageViews: 0,
        },
      ),
    ).toBe("steamy")
  })
})

describe("per-tale explicit cooldown (§11.2)", () => {
  const milestone = {
    playerTurnNumber: 12,
    lastExplicitPlayerTurn: 1,
    accountExplicitScenesUtcToday: 0,
    bondStage: "confidant",
  }

  it("blocks explicit on turns 1–5 and outside confidant/beloved", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 3,
      }),
    ).toBe(true)
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        bondStage: "friend",
      }),
    ).toBe(true)
  })

  it("blocks a second explicit scene within 10 player turns", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 15,
        lastExplicitPlayerTurn: 10,
      }),
    ).toBe(true)
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 20,
        lastExplicitPlayerTurn: 10,
      }),
    ).toBe(false)
  })

  it("blocks more than two explicit scenes per account per UTC day", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        accountExplicitScenesUtcToday: 2,
      }),
    ).toBe(true)
  })

  it("downshifts when pacing cooldown is active", () => {
    expect(
      applyExplicitBeatCap(
        "explicit",
        { rollingTotal: 0, rollingExplicit: 0, taleTotal: 0, taleExplicit: 0 },
        {
          rolling30DayTotalTurns: 0,
          rolling30DayExplicitTurns: 0,
          calendarMonthTotalPageViews: 0,
          calendarMonthExplicitPageViews: 0,
        },
        {
          playerTurnNumber: 4,
          lastExplicitPlayerTurn: null,
          accountExplicitScenesUtcToday: 0,
          bondStage: "beloved",
        },
      ),
    ).toBe("steamy")
  })
})

describe("per-tale explicit cooldown (§11.2)", () => {
  const milestone = {
    playerTurnNumber: 12,
    lastExplicitPlayerTurn: 1,
    accountExplicitScenesUtcToday: 0,
    bondStage: "confidant",
  }

  it("blocks explicit on turns 1–5 and outside confidant/beloved", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 3,
      }),
    ).toBe(true)
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        bondStage: "friend",
      }),
    ).toBe(true)
  })

  it("blocks a second explicit scene within 10 player turns", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 15,
        lastExplicitPlayerTurn: 10,
      }),
    ).toBe(true)
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        playerTurnNumber: 20,
        lastExplicitPlayerTurn: 10,
      }),
    ).toBe(false)
  })

  it("blocks more than two explicit scenes per account per UTC day", () => {
    expect(
      perTaleExplicitCooldownBlocked({
        ...milestone,
        accountExplicitScenesUtcToday: 2,
      }),
    ).toBe(true)
  })

  it("downshifts when pacing cooldown is active", () => {
    expect(
      applyExplicitBeatCap(
        "explicit",
        { rollingTotal: 0, rollingExplicit: 0, taleTotal: 0, taleExplicit: 0 },
        {
          rolling30DayTotalTurns: 0,
          rolling30DayExplicitTurns: 0,
          calendarMonthTotalPageViews: 0,
          calendarMonthExplicitPageViews: 0,
        },
        {
          playerTurnNumber: 4,
          lastExplicitPlayerTurn: null,
          accountExplicitScenesUtcToday: 0,
          bondStage: "beloved",
        },
      ),
    ).toBe("steamy")
  })
})