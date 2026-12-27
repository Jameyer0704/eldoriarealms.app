import type { QuestDef } from "@/lib/game/quests/types"

/**
 * Optional Rivervale welcome quest. Uses the QUEST stream's QuestDef shape
 * without registering into AUTHORED_QUESTS (that catalog is QUEST-owned).
 *
 * Location ids accept both hyphen and underscore forms at evaluation time.
 */
export const RIVERVALE_TUTORIAL_QUEST_ID = "q_learn_rivervale_welcome"

export const RIVERVALE_TUTORIAL_NPC_IDS = [
  "kael-thornmantle",
  "seraphine-dumont",
  "corwin-tamsell",
  "cael-maren",
  "tomas-briar",
] as const

export const RIVERVALE_TUTORIAL_INSPECT_IDS = [
  "hs-toll-slate",
  "hs-midspan-rail",
  "hs-lantern-charm",
] as const

export const RIVERVALE_TUTORIAL_PICKUP_ITEM_ID = "i-rv-silver-lantern-charm"
export const RIVERVALE_TUTORIAL_PICKUP_HOTSPOT_ID = "hs-lantern-charm"

export const RIVERVALE_TUTORIAL_QUEST: QuestDef = {
  id: RIVERVALE_TUTORIAL_QUEST_ID,
  title: "Welcome to the Lantern Bridge",
  kind: "world",
  summary:
    "A short, skippable walk across Rivervale's lantern bridge: move, talk, look closer, pick up a charm, open the journal, try one dice check, then hear how a fight begins.",
  regionId: "rivervale",
  startWhen: { type: "visit", locationId: "loc-lantern-bridge" },
  startStepId: "learn_move",
  rewards: {
    text: "You know the bridge, the journal, and how a roll works. Rivervale is open.",
    flags: ["learn_rivervale_welcome_done"],
  },
  steps: [
    {
      id: "learn_move",
      title: "Walk the bridge",
      journalText: "Move with WASD, arrows, the stick, or a tap. Cross a few tiles of the Lantern Bridge.",
      locationId: "loc-lantern-bridge",
      completeWhen: { type: "flag", flag: "learn_moved" },
      next: ["learn_talk"],
    },
    {
      id: "learn_talk",
      title: "Talk to someone",
      journalText: "Stand beside a person on the bridge and press E or Interact to talk.",
      locationId: "loc-lantern-bridge",
      npcIds: [...RIVERVALE_TUTORIAL_NPC_IDS],
      completeWhen: {
        type: "any",
        conditions: [
          { type: "talk", npcId: "kael-thornmantle" },
          { type: "talk", npcId: "seraphine-dumont" },
          { type: "talk", npcId: "corwin-tamsell" },
          { type: "talk", npcId: "cael-maren" },
          { type: "talk", npcId: "tomas-briar" },
          { type: "flag", flag: "learn_talked" },
        ],
      },
      next: ["learn_inspect"],
    },
    {
      id: "learn_inspect",
      title: "Inspect the toll slate",
      journalText: "Find the toll slate or the midspan rail and inspect it. Looking closer is not the same as taking.",
      locationId: "loc-lantern-bridge",
      completeWhen: { type: "flag", flag: "learn_inspected" },
      next: ["learn_pickup"],
    },
    {
      id: "learn_pickup",
      title: "Pick up the lantern charm",
      journalText: "A silver lantern charm hangs by the west stair. Pick it up if it is still there.",
      locationId: "loc-lantern-bridge",
      completeWhen: {
        type: "any",
        conditions: [
          { type: "have_item", itemId: RIVERVALE_TUTORIAL_PICKUP_ITEM_ID },
          { type: "flag", flag: "learn_picked_up" },
        ],
      },
      next: ["learn_journal"],
    },
    {
      id: "learn_journal",
      title: "Open the journal",
      journalText: "Open Quests or the journal. It keeps objectives without spending a turn.",
      completeWhen: { type: "flag", flag: "learn_journal" },
      next: ["learn_dice"],
    },
    {
      id: "learn_dice",
      title: "Try one dice check",
      journalText:
        "When the story asks for a roll, you roll a d20 and add a bonus. Meet the target number to succeed. A miss still continues the tale.",
      completeWhen: { type: "check", skill: "Perception/any", dc: 10 },
      failForwardText: "The lantern light still shows the way, even if the first roll is low.",
      next: ["learn_fight"],
    },
    {
      id: "learn_fight",
      title: "Hear how a fight starts",
      journalText:
        "A fight uses Armor Class and Hit Points. This welcome only marks the start; the fight itself is handled by combat.",
      completeWhen: { type: "flag", flag: "learn_fight_hook" },
      next: ["learn_next"],
    },
    {
      id: "learn_next",
      title: "Where to go next",
      journalText:
        "The Tarnished Flagon, the priory, and the road downriver to the Harbor are open. Skip this welcome any time.",
      completeWhen: { type: "flag", flag: "learn_ready_to_explore" },
      next: [],
    },
  ],
}

export function tutorialStepById(stepId: string) {
  return RIVERVALE_TUTORIAL_QUEST.steps.find((step) => step.id === stepId)
}
