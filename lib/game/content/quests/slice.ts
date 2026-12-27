import type { QuestDef } from "@/lib/game/quests/types"

/** Slice-critical Rivervale main quest: three stages, pinned journal tracking. */
export const SLICE_MAIN_QUEST_ID = "ql_slice_rivervale_lantern"

export const SLICE_MAIN_QUEST: QuestDef = {
  id: SLICE_MAIN_QUEST_ID,
  title: "Lantern Bridge Debt",
  kind: "main",
  regionId: "rivervale",
  summary:
    "A blank Crown coin on the Lantern Bridge points at Kael Thornmantle's inn debt. Hear him, ask Gran Hesk, then choose who holds the ledger.",
  startWhen: { type: "visit", locationId: "loc_rv_lantern_bridge" },
  startStepId: "meet_kael",
  rewards: {
    xp: 180,
    gold: 40,
    text: "The cider locket stays warm. Rivervale will remember which ledger you chose.",
    items: ["i_rv_cider_locket"],
    bond: [{ npcId: "kael_rivervale", kind: "helped_goal" }],
    flags: ["slice_rivervale_lantern_done"],
  },
  steps: [
    {
      id: "meet_kael",
      title: "Lantern Bridge",
      journalText: "Meet Kael Thornmantle on the Lantern Bridge and ask about the blank toll coin.",
      locationId: "loc_rv_lantern_bridge",
      npcIds: ["kael_rivervale"],
      completeWhen: { type: "talk", npcId: "kael_rivervale" },
      next: ["ask_gran"],
    },
    {
      id: "ask_gran",
      title: "Gran's ledger",
      journalText: "Ask Gran Hesk at the Tarnished Flagon which debt the Crown is calling.",
      locationId: "loc_rv_tarnished_flagon",
      npcIds: ["gran_innkeep"],
      completeWhen: { type: "talk", npcId: "gran_innkeep" },
      next: ["bridge_choice"],
    },
    {
      id: "bridge_choice",
      title: "Who holds the ledger",
      journalText: "On the Lantern Bridge, stand with Kael or report the blank coin to the Crown.",
      locationId: "loc_rv_lantern_bridge",
      npcIds: ["kael_rivervale"],
      completeWhen: { type: "choice", decisionId: "bridge_choice" },
      next: {
        branch: "bridge_choice",
        options: { stand_with_kael: [], report_crown: [] },
      },
      choices: [
        {
          branch: "stand_with_kael",
          text: "Stand with Kael and keep the ledger off the Crown books",
          flags: ["slice_stood_with_kael"],
          reward: { bond: [{ npcId: "kael_rivervale", kind: "helped_goal" }] },
        },
        {
          branch: "report_crown",
          text: "Report the blank coin to the Crown auditor",
          flags: ["slice_reported_crown"],
        },
      ],
    },
  ],
}
