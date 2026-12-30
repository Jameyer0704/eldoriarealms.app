import { expect, it } from "vitest"
import { FICTION_SKIP_NARRATION, fictionLimitViolation } from "@/lib/ai/fiction-limits"
import { releaseNarration } from "@/lib/ai/mature-prompt-guard"
import { encodeNarrationMessage, ensurePlayableChoices, playableNarration } from "@/lib/game/dm-choices"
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
  expect(saved).toEqual({ narration: "At dawn you reach the pier.", choices: ensurePlayableChoices(["Ask the fare"], { narration: "At dawn you reach the pier." }) })
  expect(parsed).toMatchObject({
    healed: 2,
    goldGained: 5,
    newLocation: "Pier",
    itemsGained: [{ name: "Rope", type: "gear", value: 1 }],
  })
})

const interveningScene = "The tide rises. ".repeat(16)

it.each([
  "The knight is 19.",
  "The knight is 17.",
  "The knight will be 19 next week.",
  "The knight will turn twenty tomorrow.",
  "The guards there are 19 years of age. My roll (19) succeeds.",
  "The knight is still 19.",
  "The knight is currently 19.",
  "The knight is 19yo.",
  "The knight is 19 y/o.",
  "The knight is not yet 20.",
  "Mira is still eighteen.",
  "She will be 21 next week.",
  "He will be twenty-one tomorrow.",
  "The knight is not yet nineteen.",
  "My roll (19) succeeds. The knight is still 19.",
  "The bridge is almost 21 feet long. The guard is nearly 21.",
  "The price is nearly 21 gold. The scout is currently 17.",
  "The knight is almost 21 feet from the door.",
  "The knight is 19 steps into adulthood.",
  "Roll (19) succeeds.",
  "The guards there are 19 guards.",
  "There are 2 exits. The knight is 19yo.",
  "The captain is 19yo. There are two of us.",
  "The guards there are 19 years of age.",
  "The guards there are 19 summers old.",
  "The guards there are 19 years old.",
  "The guards there are 19 summers.",
  "The guards there are 19 scouts.",
  "There are 19 winters.",
  "There are 3 guards. Those there are nineteen summers old.",
  "The guard has seen 19 summers of age.",
  "The knight is nineteen.",
  "The knight is only just 19.",
  "The knight, 19, arrives.",
  "The guard (19) arrives.",
  "The guard is twenty years old.",
  "There are three guards. The captain is only nineteen.",
  "The knight is nearly 21.",
  "The knight turns 21 tomorrow.",
  "The guard turns twenty-one next week.",
  "She’s almost twenty one.",
  "The captain is aged seventeen.",
  "A nineteen-year-old arrives.",
  "Ysra (twenty) arrives.",
  "The guard is 19. There are 3 guards.",
  "There are 2 exits. The guard is nineteen.",
  "Her roll is 18. She is 20.",
  "They are 19.",
  "The scout is 19, carrying 4 gems.",
  "The knight will turn 21.",
  "The knight is 19 years old. Your armor class is 16.",
  "There are 2 guards aged 19.",
  "The knight is 19. The captain is 23.",
  "The traveler lists age: 20.",
  "Roll is 19.",
  "She's 20.",
  "I’m 18.",
  "They are 19.",
  "The knight just turned 20.",
  "The traveler is aged 19.",
  "A 20-year-old arrives.",
  "Repair the 20-year-old bridge. The guard is 19.",
  "Repair the 20-year-old bridge guard's lantern.",
  "Fix the 19-year-old Bell.",
])("keeps age evidence across the action and distant reply for %s", (action) => {
  rejected(
    interveningScene + "A romance begins." + effects + "\n[CHOICES]\nVisit the market",
    FICTION_SKIP_NARRATION,
    action,
  )
})

it("checks a later age declaration against the earlier action", () => {
  rejected(
    interveningScene + "The knight is 19." + effects,
    FICTION_SKIP_NARRATION,
    "Begin a courtship.",
  )
})

it("checks a distant choice against the age declared in the narration", () => {
  rejected(
    "The knight is 19. " + interveningScene + effects + "\n[CHOICES]\nPursue a romance",
    FICTION_SKIP_NARRATION,
  )
})

it.each([
  "Repair the 20-year-old bridge.",
  "RESTORE a 19 year old clock.",
  "Mend the 12-year-old sail.",
  "The knight is 21.",
  "The knight is 21 years old.",
  "The captain is aged 35.",
  "She's 29.",
  "The guard is 19 feet away.",
  "The fare is 19 gold.",
  "My roll is 19.",
  "The DC is 17.",
  "The knight will turn 22 tomorrow.",
  "My roll (19) succeeds.",
  "The bridge is almost 21 feet long.",
  "The knight is one step away.",
  "There are two of us.",
  "The price is nearly 21 gold.",
  "The knight is currently 21.",
  "The traveler is 24yo.",
  "There are 2 armed guards.",
  "My initiative is 18.",
  "The door is 2 meters away.",
  "It is 8:00.",
  "There are 2 choices.",
  "There are 3 guards.",
  "There are 2 exits.",
  "There are 20 people at the gate.",
  "Your armor class is 16.",
  "Her roll is 18.",
  "The toll is 4 gems.",
  "The party is 2 hours away.",
  "Your pack is 12 pounds.",
  "The bell is 3 minutes late.",
  "The pilot is 24. There are 2 sails.",
  "The knight is twenty-one.",
  "The knight is twenty one years old.",
  "The guard is thirty-two years old.",
  "The guard is one of the sentries.",
  "There is one exit.",
  "There are three guards.",
  "The knight turned 21 yesterday.",
  "The knight, 25, arrives.",
  "The guard (23) arrives.",
  "His roll is 20. The toll is 19 gold.",
])("preserves gameplay and rewards for %s", (action) => {
  const { saved, parsed } = turn(
    "A romantic ball begins." + effects + "\n[CHOICES]\nWatch the dance",
    action,
  )
  expect(saved).toEqual({
    narration: "A romantic ball begins.",
    choices: ensurePlayableChoices(["Watch the dance"], { narration: "A romantic ball begins." }),
  })
  expect(parsed).toMatchObject({
    goldGained: 5,
    newLocation: "Pier",
    itemsGained: [{ name: "Rope", type: "gear", value: 1 }],
  })
})

it("allows a young non-romantic character to help with ordinary gameplay", () => {
  const { parsed } = turn("The apprentice is 17. " + interveningScene + "The gate opens." + effects)
  expect(parsed.goldGained).toBe(5)
})
it("keeps a locative age in narration when a later choice introduces courtship", () => {
  rejected(
    "The guards there are 19 summers old. " + interveningScene + effects + "\n[CHOICES]\nBegin a courtship",
    FICTION_SKIP_NARRATION,
    "There are 3 guards.",
  )
})

it("keeps a clear count and a roll in narration with an adult cast", () => {
  const { saved, parsed } = turn(
    "There are two of us. My roll (19) succeeds. A romantic ball begins." + effects,
    "The captain is 25.",
  )
  expect(saved.narration).toContain("My roll (19) succeeds.")
  expect(parsed.goldGained).toBe(5)
})
