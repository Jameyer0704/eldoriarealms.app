import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import { recoverDmOutput } from "@/lib/game/dm-output"
import {
  choiceSetsCollapsed,
  consecutiveTurnsTooSimilar,
  transcriptRepetitionReport,
} from "@/lib/game/repetition"

type Fixture = {
  raw: unknown
  expect: (out: ReturnType<typeof recoverDmOutput>) => void
}

const FIXTURES: Fixture[] = [
  {
    raw: "You enter the tavern and order a drink.",
    expect: (out) => {
      expect(out.narration.toLowerCase()).toContain("tavern")
      expect(out.choices.length).toBeGreaterThanOrEqual(2)
      expect(out.parsed.diceRollRequested).toBeFalsy()
    },
  },
  {
    raw: "",
    expect: (out) => {
      expect(out.narration).toBe("The scene holds.")
      expect(out.choices).toHaveLength(0)
    },
  },
  {
    raw: null as unknown,
    expect: (out) => {
      expect(out.narration).toBe("The scene holds.")
      expect(out.choices).toHaveLength(0)
    },
  },
  {
    raw: "The orc's axe bites. [DAMAGE: 8]",
    expect: (out) => {
      expect(out.parsed.damageTaken).toBe(8)
      expect(out.narration).not.toMatch(/\[DAMAGE/i)
    },
  },
  {
    raw: "**[DAMAGE: 8]** The blow lands.",
    expect: (out) => {
      expect(out.parsed.damageTaken).toBe(8)
      expect(out.narration).not.toContain("[")
    },
  },
  {
    raw: "You gain glory. [ xp_gained : 50 ]",
    expect: (out) => {
      expect(out.parsed.xpGained).toBe(50)
    },
  },
  {
    raw: "Pay the inn. [ GOLD_LOST : 5 ]",
    expect: (out) => {
      expect(out.parsed.goldLost).toBe(5)
    },
  },
  {
    raw: "Paid twice. [GOLD_GAINED: 10] [GOLD_GAINED: 5]",
    expect: (out) => {
      expect(out.parsed.goldGained).toBe(15)
    },
  },
  {
    raw: "Found it. [ITEM_GAINED: Iron Sword, type: weapon, value: 15]",
    expect: (out) => {
      expect(out.parsed.itemsGained[0]?.name).toBe("Iron Sword")
      expect(out.parsed.itemsGained[0]?.value).toBe(15)
    },
  },
  {
    raw: "Gates. [LOCATION: Stormhaven]",
    expect: (out) => {
      expect(out.parsed.newLocation).toBe("Stormhaven")
    },
  },
  {
    raw: "Rest. [SHORT_REST]",
    expect: (out) => {
      expect(out.parsed.shortRest).toBe(true)
    },
  },
  {
    raw: "Sleep. [LONG_REST]",
    expect: (out) => {
      expect(out.parsed.longRest).toBe(true)
    },
  },
  {
    raw: "Critical! [DEATH_SAVE: success:2]",
    expect: (out) => {
      expect(out.parsed.deathSave).toEqual({ result: "success", count: 2 })
    },
  },
  {
    raw: "Strange. [MANA_DRAIN: 5] The end.",
    expect: (out) => {
      expect(out.parsed.unparsedTags.some((tag) => tag.includes("MANA_DRAIN"))).toBe(true)
      expect(out.narration).not.toMatch(/\[MANA/i)
    },
  },
  {
    raw: "Cut off [DAMAGE: 12",
    expect: (out) => {
      expect(out.parsed.damageTaken).toBe(0)
      expect(out.narration).not.toMatch(/\[DAMAGE/i)
    },
  },
  {
    raw: "```markdown\nThe door splinters. [DAMAGE: 4]\n\n[CHOICES]\n1. Kick it again\n2. Call out\n3. Hold the torch\n```",
    expect: (out) => {
      expect(out.parsed.damageTaken).toBe(4)
      expect(out.narration).not.toMatch(/```|\[DAMAGE/i)
      expect(out.choices.some((c) => c.includes("Kick it again"))).toBe(true)
    },
  },
  {
    raw: "&#91;HEAL: 6&#93; Light returns.",
    expect: (out) => {
      expect(out.parsed.healed).toBe(6)
    },
  },
  {
    raw: "The guard blocks you.\n🎲 ROLL: d20+3 for Deception Check (DC 14)",
    expect: (out) => {
      expect(out.parsed.diceRollRequested?.dc).toBe(14)
      expect(out.choices.length).toBe(0)
    },
  },
  {
    raw: "[CHOICES]\n1. Draw steel\n2. Offer a truce",
    expect: (out) => {
      expect(out.choices).toHaveLength(2)
      expect(out.narration.trim().length).toBeGreaterThan(0)
      expect(new Set(out.choices.map((c) => c.toLowerCase())).size).toBe(out.choices.length)
    },
  },
  {
    raw: "[CHOICES]\n1. Draw steel\n1. Draw steel\n2. Draw steel",
    expect: (out) => {
      expect(out.choices.some((c) => /draw steel/i.test(c))).toBe(true)
      expect(out.choices.length).toBeGreaterThanOrEqual(2)
      expect(new Set(out.choices.map((c) => c.toLowerCase())).size).toBe(out.choices.length)
    },
  },
  {
    raw: "Line.\n[CHOICES]\n1. Take the bold risk now\n2. Show what you feel\n3. Find the clever angle\n4. Hold, then strike",
    expect: (out) => {
      expect(out.choices.length).toBeGreaterThanOrEqual(2)
      expect(out.choices.some((c) => /take the bold risk now/i.test(c))).toBe(false)
    },
  },
  {
    raw: `${"A".repeat(25_000)} [DAMAGE: 2]`,
    expect: (out) => {
      expect([0, 2]).toContain(out.parsed.damageTaken ?? 0)
      expect(out.recovered).toBe(true)
    },
  },
  {
    raw: "Gold [GOLD_GAINED: 1]\n[XP_GAINED: 2]\n[HEAL: 3]",
    expect: (out) => {
      expect(out.parsed.goldGained).toBe(1)
      expect(out.parsed.xpGained).toBe(2)
      expect(out.parsed.healed).toBe(3)
      expect(out.narration).not.toContain("[")
    },
  },
  {
    raw: "You feel whole. [LONG_REST]\n[CHOICES]\n1. Wake\n2. Listen\n3. Arm yourself",
    expect: (out) => {
      expect(out.parsed.longRest).toBe(true)
      expect(out.choices.length).toBe(3)
      expect(out.narration).not.toMatch(/\[LONG_REST/i)
    },
  },
]

describe("dm coherence eval", () => {
  it("recovers every parser fixture", () => {
    const results = FIXTURES.map((fixture) => recoverDmOutput(fixture.raw))
    for (let i = 0; i < FIXTURES.length; i++) {
      FIXTURES[i]!.expect(results[i]!)
      expect(results[i]!.recovered, `fixture ${i + 1}`).toBe(true)
    }
    const clean = results.filter((r) => r.recovered).length
    expect(clean / results.length).toBeGreaterThanOrEqual(0.95)
    expect(clean).toBe(results.length)
  })

  it("resets shared regex state across SHORT_REST parses", () => {
    for (let i = 0; i < 50; i++) {
      expect(recoverDmOutput("Breath. [SHORT_REST]").parsed.shortRest).toBe(true)
    }
  })

  it("flags transcript repetition and clichés", () => {
    const gran =
      "Gran slides a mug toward you with a look that says she already knows your name."
    const turns = [
      "The lantern light pools on the bar as rain needles the windows. Kael watches the door without seeming to.",
      "The lantern light pools on the bar as rain needles the glass. Kael watches the entrance without seeming to.",
      `Rivervale market bustles under paper lanterns; a fishmonger argues with a bard about spoiled trout.\n\n${gran}`,
      gran,
      "The crypt stairs smell of damp stone; your torch gutters in the draft below the old chapel.",
      "Her breath hitched as the air crackled.",
      "The ridge trail winds past shattered watchtowers and distant wolf howls under a violet sky.",
      "The camp settles while stew simmers and someone tunes a lute badly near the cookfire.",
    ]
    const report = transcriptRepetitionReport(turns)
    expect(report.similarPairs).toBeGreaterThanOrEqual(1)
    expect(report.repeatedLineCount).toBeGreaterThanOrEqual(1)
    expect(report.clicheHits).toEqual(expect.arrayContaining(["breath hitched", "the air crackled"]))
  })

  it("allows clearly different transcript pairs", () => {
    const turns = [
      "Snow crowns the Frosthold wall while wolves circle distant tents.",
      "Rivervale market bustles under paper lanterns; a bard argues with a fishmonger.",
    ]
    expect(transcriptRepetitionReport(turns).similarPairs).toBe(0)
    expect(consecutiveTurnsTooSimilar(turns[0]!, turns[1]!)).toBe(false)
  })

  it("detects collapsed choice lanes", () => {
    const same = ["Charge the door", "Kiss their hand", "Lie to the guard"]
    expect(choiceSetsCollapsed(same, [...same])).toBe(true)
    expect(
      choiceSetsCollapsed(
        ["Charge the door", "Kiss their hand", "Lie to the guard"],
        ["Hold the line", "Ask what they fear", "Map the side hall"],
      ),
    ).toBe(false)

    const repetitive = [same, same, same, same, same, same]
    let collapsedPairs = 0
    for (let i = 1; i < repetitive.length; i++) {
      if (choiceSetsCollapsed(repetitive[i - 1]!, repetitive[i]!)) collapsedPairs++
    }
    expect(collapsedPairs).toBeGreaterThanOrEqual(3)

    const diverse = [
      ["Charge the door", "Kiss their hand", "Lie to the guard"],
      ["Hold the line", "Ask what they fear", "Map the side hall"],
      ["Pay the ferryman", "Search the cellar", "Signal the watch"],
      ["Speak to the priest", "Hide in the loft", "Follow the footprints"],
    ]
    for (let i = 1; i < diverse.length; i++) {
      expect(choiceSetsCollapsed(diverse[i - 1]!, diverse[i]!)).toBe(false)
    }
  })
})