import type { QuestDef } from "@/lib/game/quests/types"

/** PG-13 companion quests. Romance stays at a vow, a kept secret, or a shared watch. */
export const QUESTLINE_COMPANION_QUESTS: QuestDef[] = [
  {
    id: "ql_companion_kael",
    title: "The Third Lamp",
    kind: "romance",
    regionId: "rivervale",
    romanceNpcId: "kael_rivervale",
    summary:
      "Kael Thornmantle keeps the third lamp on the Lantern Bridge for people the Crown would rather forget. He will not say what he wants unless you stay.",
    startWhen: { type: "bond", npcId: "kael_rivervale", stage: "friend" },
    startStepId: "third_lamp",
    rewards: {
      xp: 160,
      gold: 20,
      text: "The cider locket warms. Kael leaves the third lamp lit.",
      items: ["i_rv_cider_locket"],
      bond: [{ npcId: "kael_rivervale", kind: "shared_watch" }],
    },
    steps: [
      {
        id: "third_lamp",
        title: "Third lamp",
        journalText: "Meet Kael under the third lamp on the Lantern Bridge after you are friends.",
        locationId: "loc_rv_lantern_bridge",
        npcIds: ["kael_rivervale"],
        completeWhen: { type: "talk", npcId: "kael_rivervale" },
        next: ["lamp_vow"],
      },
      {
        id: "lamp_vow",
        title: "A vow or a watch",
        journalText: "Choose whether to share the third-lamp watch with Kael or keep the night friendly.",
        locationId: "loc_rv_lantern_bridge",
        npcIds: ["kael_rivervale"],
        completeWhen: { type: "choice", decisionId: "lamp_vow" },
        next: {
          branch: "lamp_vow",
          options: { share_watch: [], stay_friends: [] },
        },
        choices: [
          {
            branch: "share_watch",
            text: "Share the third-lamp watch and let the vow stay unspoken",
            flags: ["ql_kael_shared_watch"],
            reward: { bond: [{ npcId: "kael_rivervale", kind: "shared_watch" }] },
          },
          {
            branch: "stay_friends",
            text: "Keep the night friendly and leave the vow for later",
            flags: ["ql_kael_stayed_friends"],
          },
        ],
      },
    ],
  },
  {
    id: "ql_companion_ysra",
    title: "Salt on Her Coat",
    kind: "romance",
    regionId: "harbor_estuary",
    romanceNpcId: "ysra_venn",
    summary:
      "Ysra Venn will ferry anyone the list forgets, and she is afraid the river is the only place she is wanted.",
    startWhen: { type: "bond", npcId: "ysra_venn", stage: "friend" },
    startStepId: "grove_wait",
    rewards: {
      xp: 160,
      gold: 15,
      text: "Ysra tucks the pear-blossom comb into her coat like a promise she can survive.",
      items: ["i_pear_blossom_comb"],
      bond: [{ npcId: "ysra_venn", kind: "kept_promise" }],
    },
    steps: [
      {
        id: "grove_wait",
        title: "Moonpetal at dusk",
        journalText: "Find Ysra at Moonpetal Grove and hear why she will not step off the ferry.",
        locationId: "loc_moonpetal_grove",
        npcIds: ["ysra_venn"],
        completeWhen: { type: "visit", locationId: "loc_moonpetal_grove" },
        next: ["comb_promise"],
      },
      {
        id: "comb_promise",
        title: "A kept promise",
        journalText: "Give Ysra the pear-blossom comb, or tell her you will wait on the dock.",
        locationId: "loc_moonpetal_grove",
        npcIds: ["ysra_venn"],
        completeWhen: { type: "choice", decisionId: "comb_promise" },
        next: {
          branch: "comb_promise",
          options: { give_comb: [], wait_dock: [] },
        },
        choices: [
          {
            branch: "give_comb",
            text: "Give Ysra the pear-blossom comb and ask her to keep one evening ashore",
            flags: ["ql_ysra_comb"],
            reward: { bond: [{ npcId: "ysra_venn", kind: "kept_promise" }] },
          },
          {
            branch: "wait_dock",
            text: "Promise to wait on the dock whenever the ferry comes back",
            flags: ["ql_ysra_wait"],
          },
        ],
      },
    ],
  },
  {
    id: "ql_companion_sera",
    title: "The Ribbon She Won't Wear Twice",
    kind: "romance",
    regionId: "llerivalen",
    romanceNpcId: "sera_llerivalen",
    summary:
      "Seraphine DuMont catalogues the Hollow Crown's victims in a ribbon she only wears once. She wants one person who will not sell the list.",
    startWhen: { type: "bond", npcId: "sera_llerivalen", stage: "friend" },
    startStepId: "gallery_ribbon",
    rewards: {
      xp: 170,
      gold: 30,
      text: "Seraphine lets you keep the ribbon. The list stays between two people.",
      items: ["i_ll_masquerade_ribbon"],
      bond: [{ npcId: "sera_llerivalen", kind: "kept_secret" }],
    },
    steps: [
      {
        id: "gallery_ribbon",
        title: "One wearing",
        journalText: "Meet Seraphine in the Masked Gallery and ask why the ribbon is only worn once.",
        locationId: "loc_ll_masked_gallery",
        npcIds: ["sera_llerivalen"],
        completeWhen: { type: "talk", npcId: "sera_llerivalen" },
        next: ["ribbon_choice"],
      },
      {
        id: "ribbon_choice",
        title: "Keep the list",
        journalText: "Choose to keep Seraphine's list secret, or return the ribbon to the court.",
        locationId: "loc_ll_palace_balcony",
        npcIds: ["sera_llerivalen"],
        completeWhen: { type: "choice", decisionId: "ribbon_choice" },
        next: {
          branch: "ribbon_choice",
          options: { keep_list: [], return_ribbon: [] },
        },
        choices: [
          {
            branch: "keep_list",
            text: "Keep the list secret and walk her off the balcony",
            flags: ["ql_sera_kept_list"],
            reward: { bond: [{ npcId: "sera_llerivalen", kind: "kept_secret" }] },
          },
          {
            branch: "return_ribbon",
            text: "Return the ribbon and leave the court between you",
            flags: ["ql_sera_returned_ribbon"],
          },
        ],
      },
    ],
  },
]
