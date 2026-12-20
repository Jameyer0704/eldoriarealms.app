import { describe, expect, it } from "vitest"
import {
  BOSS_HARBOR_BAILIFF_VANE,
  BOSS_LORD_INQUISITOR_MALCOR,
  ELDORIA_STORY_BOSSES,
  bossById,
  detectPhaseTransition,
  phaseFromHp,
  phaseBreakpointHp,
  normalizeTelegraphDuration,
  isValidTelegraphDuration,
  advanceTelegraph,
  resolveCounter,
  recommendStance,
} from "@/lib/game/bosses"

describe("boss catalog", () => {
  it("defines six story bosses including Malcor from Sage batch-03", () => {
    expect(ELDORIA_STORY_BOSSES).toHaveLength(6)
    expect(BOSS_LORD_INQUISITOR_MALCOR.id).toBe("boss-lord-inquisitor-malcor")
    expect(BOSS_LORD_INQUISITOR_MALCOR.storyFlags).toContain("boss_malcor_done")
    expect(BOSS_LORD_INQUISITOR_MALCOR.dropItemIds).toContain("i_boss_ink_signet")
  })

  it("maps each boss to a Lyra cartoon art slug", () => {
    const slugs = ELDORIA_STORY_BOSSES.map((b) => b.artSlug)
    expect(slugs.sort()).toEqual(["korr", "malcor", "sola", "sylphira", "vane", "vespera"])
  })

  it("looks up Malcor by id", () => {
    expect(bossById("boss-lord-inquisitor-malcor")?.name).toMatch(/Malcor/)
  })
})

describe("boss phases", () => {
  it("uses 50% threshold for 2-phase Vane", () => {
    expect(phaseFromHp(48, 48, 2)).toBe(1)
    expect(phaseFromHp(25, 48, 2)).toBe(1)
    expect(phaseFromHp(24, 48, 2)).toBe(2)
  })

  it("uses 66/33 thresholds for 3-phase Malcor", () => {
    expect(phaseFromHp(72, 72, 3)).toBe(1)
    expect(phaseFromHp(49, 72, 3)).toBe(1)
    expect(phaseFromHp(48, 72, 3)).toBe(2)
    expect(phaseFromHp(25, 72, 3)).toBe(2)
    expect(phaseFromHp(24, 72, 3)).toBe(3)
  })

  it("emits boss_phase_change on transition", () => {
    const t = detectPhaseTransition(25, 23, 72, 3)
    expect(t?.uiEvent).toBe("boss_phase_change")
    expect(t?.fromPhase).toBe(2)
    expect(t?.toPhase).toBe(3)
  })

  it("reports breakpoint HP for narrator blocks", () => {
    expect(phaseBreakpointHp(2, 72, 3)).toBe(Math.floor(72 * 0.66))
    expect(phaseBreakpointHp(2, 48, 2)).toBe(24)
  })
})

describe("boss telegraphs", () => {
  it("clamps duration to 600–1200ms", () => {
    expect(normalizeTelegraphDuration(400)).toBe(600)
    expect(normalizeTelegraphDuration(2000)).toBe(1200)
    expect(isValidTelegraphDuration(800)).toBe(true)
    expect(isValidTelegraphDuration(500)).toBe(false)
  })

  it("every catalog telegraph is valid duration", () => {
    for (const boss of ELDORIA_STORY_BOSSES) {
      for (const phase of boss.phases) {
        expect(isValidTelegraphDuration(normalizeTelegraphDuration(phase.telegraph.durationMs))).toBe(
          true,
        )
      }
    }
  })

  it("completes telegraph tick at duration", () => {
    const tg = BOSS_LORD_INQUISITOR_MALCOR.phases[0].telegraph
    const done = advanceTelegraph(tg, 900)
    expect(done.complete).toBe(true)
  })
})

describe("boss weaknesses", () => {
  it("matches Malcor phantom counter to duet spell or wit", () => {
    const phase = BOSS_LORD_INQUISITOR_MALCOR.phases[1]
    const duet = resolveCounter(phase, {
      stance: "heart",
      usedDuetSpellId: "duet_starlight_alignment",
    })
    expect(duet.matched).toBe(true)
    const wit = resolveCounter(phase, { stance: "wit" })
    expect(wit.matched).toBe(true)
  })

  it("recommends a stance per phase", () => {
    const phase = BOSS_HARBOR_BAILIFF_VANE.phases[1]
    expect(recommendStance(phase)).toBe("wit")
  })
})