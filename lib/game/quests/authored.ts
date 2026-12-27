import {
  QUESTLINE_COMPANION_QUESTS,
  QUESTLINE_MAIN_QUESTS,
  SLICE_MAIN_QUEST,
} from "@/lib/game/content/quests"
import { LIBRARY_QUEST_DEFS } from "@/lib/game/quests/library-quests"
import type { QuestDef } from "@/lib/game/quests/types"

export const AUTHORED_QUESTS: QuestDef[] = [
  {
    id: "q_names_that_fade",
    title: "The Names That Fade",
    kind: "main",
    summary: "Twelve names vanished from the ferry list; the harbor wants truth.",
    startWhen: "campaign_start",
    startStepId: "sign_list",
    rewards: {
      text: "The proof stays with you; your ally remembers who you trusted.",
      items: ["i_forged_seal_rubbing"],
      unlocks: ["loc_sunken_court"],
    },
    steps: [
      {
        id: "sign_list",
        title: "Sign the list",
        journalText: "Sign the ferry list and watch what happens to the twelve faded names.",
        locationId: "loc_harbor_docks",
        completeWhen: { type: "flag", flag: "opening_done" },
        next: ["trust_register"],
        onComplete: [{ type: "set_flag", flag: "opening_done" }],
      },
      {
        id: "trust_register",
        title: "Choose your ally",
        journalText: "Decide whether Ysra or Orren should hold the tide register tonight.",
        locationId: "loc_harbor_docks",
        completeWhen: { type: "choice", decisionId: "trust_register" },
        next: {
          branch: "trust",
          options: { ysra: "cross_ysra", orren: "copy_orren" },
        },
      },
      {
        id: "cross_ysra",
        title: "Cross with Ysra",
        journalText: "Cross the river with Ysra and recover the salt glass bead under the pier.",
        locationId: "loc_harbor_docks",
        npcIds: ["ysra_venn"],
        completeWhen: { type: "have_item", itemId: "i_salt_glass_bead" },
        next: ["archive_search"],
      },
      {
        id: "copy_orren",
        title: "Copy the seal",
        journalText: "Hold the ferry while Orren copies the forged seal at the observatory.",
        locationId: "loc_tide_observatory",
        npcIds: ["orren_vale"],
        completeWhen: { type: "have_item", itemId: "i_forged_seal_rubbing" },
        next: ["archive_search"],
      },
      {
        id: "archive_search",
        title: "Salt Archive",
        journalText: "Search the Salt Archive reading room for who altered the tide register.",
        locationId: "loc_salt_archive",
        completeWhen: { type: "check", skill: "Perception", dc: 13 },
        next: ["question_cael"],
      },
      {
        id: "question_cael",
        title: "Maren Manor",
        journalText: "Question Lord Cael Maren at Maren Manor about the quiet buyer.",
        locationId: "loc_maren_manor",
        npcIds: ["cael_maren"],
        completeWhen: { type: "talk", npcId: "cael_maren" },
        next: ["court_truth"],
      },
      {
        id: "court_truth",
        title: "Court approach",
        journalText: "At the Sunken Court approach, choose whether to publish the proof or trade it.",
        locationId: "loc_sunken_court",
        completeWhen: { type: "choice", decisionId: "court_truth" },
        next: [],
        onComplete: [{ type: "set_flag", flag: "faction_hook" }],
      },
    ],
  },
  {
    id: "q_ysra_crossing",
    title: "The Crossing She Won't Make",
    kind: "romance",
    summary: "Ysra admits she never leaves the river; the cove asks what you want.",
    romanceNpcId: "ysra_venn",
    startWhen: { type: "bond", npcId: "ysra_venn", stage: "friend" },
    startStepId: "ysra_friend",
    rewards: {
      text: "Ysra tucks the pear-blossom comb away like a promise.",
      items: ["i_pear_blossom_comb"],
    },
    steps: [
      {
        id: "ysra_friend",
        title: "Friend",
        journalText: "Spend time with Ysra until she counts you as a friend.",
        completeWhen: { type: "bond", npcId: "ysra_venn", stage: "friend" },
        next: ["grove_dusk"],
      },
      {
        id: "grove_dusk",
        title: "Moonpetal at dusk",
        journalText: "Find Ysra at Moonpetal Grove at dusk and hear why she never leaves.",
        locationId: "loc_moonpetal_grove",
        npcIds: ["ysra_venn"],
        completeWhen: { type: "visit", locationId: "loc_moonpetal_grove" },
        next: ["ysra_gift"],
      },
      {
        id: "ysra_gift",
        title: "A kept promise",
        journalText: "Give Ysra a gift she loves or keep a promise that matters to her.",
        completeWhen: { type: "flag", flag: "promise_kept_ysra" },
        next: ["hidden_cove"],
      },
      {
        id: "hidden_cove",
        title: "Hidden cove",
        journalText: "Sail to her hidden cove despite the tricky current.",
        completeWhen: { type: "check", skill: "Dexterity", dc: 12 },
        next: ["ysra_spark"],
      },
      {
        id: "ysra_spark",
        title: "A moment with Ysra",
        journalText: "The cove holds its breath; decide whether to lean in, wait, or stay friends.",
        completeWhen: { type: "choice", decisionId: "ysra_spark" },
        next: [],
      },
    ],
  },
  {
    id: "q_orren_star",
    title: "A Star Under the Water",
    kind: "romance",
    summary: "Orren chases a star reflected in the harbor; the dawn lens finds its way home.",
    romanceNpcId: "orren_vale",
    startWhen: { type: "bond", npcId: "orren_vale", stage: "friend" },
    startStepId: "orren_friend",
    rewards: {
      text: "Orren keeps the dawn lens—and a little more trust in you.",
      items: ["i_dawn_lens"],
    },
    steps: [
      {
        id: "orren_friend",
        title: "Friend",
        journalText: "Earn Orren’s steady friendship before you ask about the forged seal.",
        completeWhen: { type: "bond", npcId: "orren_vale", stage: "friend" },
        next: ["orren_proof"],
      },
      {
        id: "orren_proof",
        title: "Forged seal",
        journalText: "Help Orren prove the tide register seal was forged.",
        completeWhen: { type: "have_item", itemId: "i_forged_seal_rubbing" },
        next: ["pier_night"],
      },
      {
        id: "pier_night",
        title: "Pier at night",
        journalText: "Meet Orren on the pier at night when the harbor mirrors the sky.",
        locationId: "loc_harbor_docks",
        npcIds: ["orren_vale"],
        completeWhen: { type: "visit", locationId: "loc_harbor_docks" },
        next: ["dawn_lens"],
      },
      {
        id: "dawn_lens",
        title: "Dawn lens",
        journalText: "Recover Orren’s dawn lens from the night market or bargain for it.",
        completeWhen: { type: "check", skill: "Investigation", dc: 12 },
        next: ["return_lens"],
      },
      {
        id: "return_lens",
        title: "Return the lens",
        journalText: "Place the dawn lens back in Orren’s hand on the observatory balcony.",
        completeWhen: { type: "give_item", itemId: "i_dawn_lens", npcId: "orren_vale" },
        next: [],
      },
    ],
  },
]

export const ALL_QUEST_DEFS: QuestDef[] = [
  ...AUTHORED_QUESTS,
  ...LIBRARY_QUEST_DEFS,
  SLICE_MAIN_QUEST,
  ...QUESTLINE_MAIN_QUESTS.filter((quest) => quest.id !== SLICE_MAIN_QUEST.id),
  ...QUESTLINE_COMPANION_QUESTS,
]

const QUEST_ID_ALIASES: Record<string, string> = {
  q_harbor_names_that_fade: "q_names_that_fade",
  "q-harbor-names-that-fade": "q_names_that_fade",
}

export function questDefById(id: string): QuestDef | undefined {
  id = QUEST_ID_ALIASES[id] ?? id
  return ALL_QUEST_DEFS.find((q) => q.id === id)
}

export function stepDef(questId: string, stepId: string) {
  const quest = questDefById(questId)
  return quest?.steps.find((s) => s.id === stepId)
}