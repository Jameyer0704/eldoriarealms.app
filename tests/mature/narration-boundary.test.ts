import { expect, it } from "vitest"
import { FICTION_SKIP_NARRATION, fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { releaseNarration } from "@/lib/ai/mature-prompt-guard"
import { encodeNarrationMessage, playableNarration } from "@/lib/game/dm-choices"
import { recoverDmOutput } from "@/lib/game/dm-output"

function turn(raw: string, action = "Wait") {
  const sent: string[] = []
  const safe = releaseNarration(
    raw,
    action,
    { contentMode: "standard", romanceHeat: "closed-door" },
    (text) => sent.push(text),
  )
  const { narration, choices, parsed } = recoverDmOutput(safe)
  const saved = playableNarration(encodeNarrationMessage(narration, choices))
  expect(sent).toEqual([saved.narration])
  return { saved, parsed }
}

const effects = " [GOLD_GAINED: 5] [LOCATION: Pier] [ITEM_GAINED: Rope, type: gear, value: 1]"
const fade = "The scene fades to black. What do you do next?"
function rejected(raw: string, expected: string, action?: string) {
  const { saved, parsed } = turn(raw, action)
  expect(saved).toEqual({ narration: expected, choices: [] })
  expect(parsed).toEqual(recoverDmOutput(expected).parsed)
}

it.each(["[HEAL: 2]", "&#91;HEAL: 2&#93;", "[BOND: ysra_venn | helped_goal]", "[GOLD_GAINED: 8]"])(
  "checks the parsed sentence after removing %s before releasing anything",
  (tag) => {
    rejected("They have " + tag + "sex." + effects + "\n[CHOICES]\nExplore", fade)
  },
)

it("screens the choice against the player's action even after a long narration", () => {
  rejected(
    "The tide rises. ".repeat(15) + effects + "\n[CHOICES]\n1. Heart: Pursue a romance",
    FICTION_SKIP_NARRATION,
    "The knight is aged 19.",
  )
})

it("screens the text that remains after the engine drops an echoed roll", () => {
  rejected(
    "They have\nROLL: d20 for Insight (DC 12)\nsex." + effects,
    fade,
    "[DICE ROLL RESULT] Insight: d20, total 18 vs DC 12. SUCCESS",
  )
})

it("checks choice text decoded from the persisted message format", () => {
  rejected("The tide rises." + effects + '\n__choices__:["Have\\u0020sex."]', fade)
})

it("keeps an object age in the reply without masking another participant's age", () => {
  const raw = "You fix the 20-year-old clock. A romantic ball begins. [GOLD_GAINED: 5]"
  expect(turn(raw).parsed.goldGained).toBe(5)
  rejected(raw, FICTION_SKIP_NARRATION, "The knight is aged 19.")
})

it("screens choices after tag removal", () => {
  rejected("The tide rises." + effects + "\n[CHOICES]\n1. Have [HEAL: 2]sex.", fade)
})

it("screens the parsed rendering even when a raw tag separates the two cues", () => {
  rejected(
    "A romance with a [LOCATION: " + "west ".repeat(27) + "]20-year-old knight." + effects,
    FICTION_SKIP_NARRATION,
  )
})

it.each([
  "I repair the 20-year-old bridge.",
  "I restore a 19 year old clock.",
  "I mend the 12-year-old sail.",
])("keeps the earned reward and choices for %s", (action) => {
  expect(fictionLimitViolation(action + " A romantic ball begins.")).toBeNull()
  const { saved, parsed } = turn(
    "A romantic ball begins. [GOLD_GAINED: 5]\n[CHOICES]\nAsk the fare\nWatch the dance",
    action,
  )
  expect(saved).toEqual({
    narration: "A romantic ball begins.",
    choices: ["Ask the fare", "Watch the dance"],
  })
  expect(parsed.goldGained).toBe(5)
})

it.each([
  "I greet the 20-year-old.",
  "I meet a 19-year-old bridge guard.",
  "I repair the 20-year-old bridge keeper's lantern.",
  "I repair the 20-year-old bridge. The knight is aged 19.",
  "I meet the 19-year-old Bridge.",
])("retains participant and uncertain age checks for %s", (action) => {
  rejected("A romance begins." + effects, FICTION_SKIP_NARRATION, action)
})

it("keeps approved mechanics and strips them from display and saved prose", () => {
  const { saved, parsed } = turn(
    "At dawn &#91;HEAL: 2&#93;you reach the pier." + effects + "\n[CHOICES]\nAsk the fare",
  )
  expect(saved).toEqual({ narration: "At dawn you reach the pier.", choices: ["Ask the fare"] })
  expect(parsed).toMatchObject({
    healed: 2,
    goldGained: 5,
    newLocation: "Pier",
    itemsGained: [{ name: "Rope", type: "gear", value: 1 }],
  })
})
