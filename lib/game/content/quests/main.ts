import { SLICE_MAIN_QUEST } from "@/lib/game/content/quests/slice"
import type { QuestDef } from "@/lib/game/quests/types"

const HARBOR_MAIN: QuestDef = {
  id: "ql_main_harbor_names",
  title: "The Names That Thin",
  kind: "main",
  regionId: "harbor_estuary",
  summary:
    "Twelve names thin on the ferry list. Ysra wants them ferried clear before Harbor Bailiff Vane drinks the proof.",
  startWhen: { type: "visit", locationId: "loc_harbor_docks" },
  startStepId: "read_the_list",
  rewards: {
    xp: 200,
    gold: 50,
    text: "The salt-glass bead stays warm. The estuary will remember which proof you kept.",
    items: ["i_salt_glass_bead"],
    bond: [{ npcId: "ysra_venn", kind: "helped_goal" }],
    flags: ["ql_harbor_names_done", "unlock_rivervale"],
  },
  steps: [
    {
      id: "read_the_list",
      title: "The thinning list",
      journalText: "Read the ferry list with Ysra Venn at the Harbor Docks and name who is fading.",
      locationId: "loc_harbor_docks",
      npcIds: ["ysra_venn"],
      completeWhen: { type: "talk", npcId: "ysra_venn" },
      next: ["salt_proof"],
    },
    {
      id: "salt_proof",
      title: "Salt Archive proof",
      journalText: "Collect the forged seal rubbing from the Salt Archive before the bailiff seals the room.",
      locationId: "loc_salt_archive",
      completeWhen: { type: "have_item", itemId: "i_forged_seal_rubbing" },
      failWhen: { type: "flag", flag: "bailiff_alerted" },
      failHint: "Bailiff Vane sealed the archive. The names stay thin.",
      next: ["court_proof"],
    },
    {
      id: "court_proof",
      title: "Who keeps the proof",
      journalText: "At the Sunken Court, publish the proof or trade it for the twelve's passage.",
      locationId: "loc_sunken_court",
      npcIds: ["ysra_venn", "cael_maren"],
      completeWhen: { type: "choice", decisionId: "court_proof" },
      next: {
        branch: "court_proof",
        options: { publish_proof: [], trade_passage: [] },
      },
      choices: [
        {
          branch: "publish_proof",
          text: "Publish the forged seal so the estuary can read the twelve names",
          flags: ["ql_published_proof"],
          reward: { flags: ["ql_published_proof"] },
        },
        {
          branch: "trade_passage",
          text: "Trade the proof to Cael for the twelve's quiet passage",
          flags: ["ql_traded_passage"],
          reward: { flags: ["ql_traded_passage"], bond: [{ npcId: "cael_maren", kind: "shared_secret" }] },
        },
      ],
    },
  ],
}

const LLERIVALEN_MAIN: QuestDef = {
  id: "ql_main_llerivalen_mask",
  title: "A Mask for the Hollow Crown",
  kind: "main",
  regionId: "llerivalen",
  summary: "Seraphine DuMont keeps a list of names the Hollow Crown has already drunk. The masquerade is the only door.",
  prerequisites: [{ type: "quest_complete", questId: SLICE_MAIN_QUEST.id }],
  startWhen: { type: "visit", locationId: "loc_ll_masked_gallery" },
  startStepId: "borrow_a_mask",
  rewards: {
    xp: 240,
    gold: 80,
    text: "The masquerade ribbon remembers the name you refused to give the crown.",
    items: ["i_ll_masquerade_ribbon"],
    flags: ["ql_llerivalen_mask_done", "unlock_silvergale"],
    bond: [{ npcId: "sera_llerivalen", kind: "shared_secret" }],
  },
  steps: [
    {
      id: "borrow_a_mask",
      title: "Masked gallery",
      journalText: "Meet Seraphine in the Masked Gallery and take the ribbon she will not wear twice.",
      locationId: "loc_ll_masked_gallery",
      npcIds: ["sera_llerivalen"],
      completeWhen: { type: "talk", npcId: "sera_llerivalen" },
      next: ["balcony_name"],
    },
    {
      id: "balcony_name",
      title: "A name on the balcony",
      journalText: "On the palace balcony, choose whether the Queen hears the stolen name or the court does not.",
      locationId: "loc_ll_palace_balcony",
      npcIds: ["sera_llerivalen"],
      completeWhen: { type: "choice", decisionId: "balcony_name" },
      next: {
        branch: "balcony_name",
        options: { tell_queen: [], keep_quiet: [] },
      },
      choices: [
        {
          branch: "tell_queen",
          text: "Tell the Queen the name the crown tried to drink",
          flags: ["ql_told_queen"],
        },
        {
          branch: "keep_quiet",
          text: "Keep the name between you and Seraphine",
          flags: ["ql_kept_the_name"],
          reward: { bond: [{ npcId: "sera_llerivalen", kind: "kept_secret" }] },
        },
      ],
    },
  ],
}

const SILVERGALE_MAIN: QuestDef = {
  id: "ql_main_silvergale_shard",
  title: "The Vault That Forgot",
  kind: "main",
  regionId: "silvergale",
  summary: "Lyra Moonwhisper's Memory Vault is missing a shard. The moonwell still remembers the hand that took it.",
  prerequisites: [{ type: "quest_complete", questId: "ql_main_llerivalen_mask" }],
  startWhen: { type: "visit", locationId: "loc_sg_memory_vault" },
  startStepId: "ask_lyra",
  rewards: {
    xp: 260,
    gold: 70,
    text: "The star pendant cools. One stolen memory is back in the vault.",
    items: ["i_sg_star_pendant"],
    flags: ["ql_silvergale_shard_done", "unlock_frosthold"],
    bond: [{ npcId: "lyra_silvergale", kind: "helped_goal" }],
  },
  steps: [
    {
      id: "ask_lyra",
      title: "Ask the archivist",
      journalText: "Ask Lyra Moonwhisper which memory the vault can no longer speak.",
      locationId: "loc_sg_memory_vault",
      npcIds: ["lyra_silvergale"],
      completeWhen: { type: "talk", npcId: "lyra_silvergale" },
      next: ["moonwell_shard"],
    },
    {
      id: "moonwell_shard",
      title: "Moonwell shard",
      journalText: "Collect the vault prism from the moonwell and bring the missing memory home.",
      locationId: "loc_sg_moonwell",
      completeWhen: { type: "have_item", itemId: "i_sg_vault_prism" },
      next: [],
    },
  ],
}

const FROSTHOLD_MAIN: QuestDef = {
  id: "ql_main_frosthold_oath",
  title: "The Wolf Gate Oath",
  kind: "main",
  regionId: "frosthold",
  summary: "Theron keeps the Wolf Gate. An oath written in frost will not hold if the wrong name is spoken.",
  prerequisites: [{ type: "quest_complete", questId: "ql_main_silvergale_shard" }],
  startWhen: { type: "visit", locationId: "loc_fh_wolf_gate" },
  startStepId: "gate_watch",
  rewards: {
    xp: 280,
    gold: 90,
    text: "The iron ring bites cold. Frosthold counts you among the watch.",
    items: ["i_fh_iron_ring"],
    flags: ["ql_frosthold_oath_done", "unlock_emberforge"],
    bond: [{ npcId: "theron_frosthold", kind: "oath_kept" }],
  },
  steps: [
    {
      id: "gate_watch",
      title: "Wolf Gate",
      journalText: "Stand the Wolf Gate watch with Theron and hear which oath is cracking.",
      locationId: "loc_fh_wolf_gate",
      npcIds: ["theron_frosthold"],
      completeWhen: { type: "talk", npcId: "theron_frosthold" },
      next: ["mead_oath"],
    },
    {
      id: "mead_oath",
      title: "Oath in the mead hall",
      journalText: "In the mead hall, swear the gate oath or leave the watch to Brenna.",
      locationId: "loc_fh_mead_hall",
      npcIds: ["theron_frosthold", "brenna_kestrel"],
      completeWhen: { type: "choice", decisionId: "mead_oath" },
      next: {
        branch: "mead_oath",
        options: { swear_oath: [], yield_watch: [] },
      },
      choices: [
        {
          branch: "swear_oath",
          text: "Swear the Wolf Gate oath beside Theron",
          flags: ["ql_swore_wolf_oath"],
          reward: { bond: [{ npcId: "theron_frosthold", kind: "oath_kept" }] },
        },
        {
          branch: "yield_watch",
          text: "Leave the watch to Brenna Kestrel",
          flags: ["ql_yielded_watch"],
          reward: { bond: [{ npcId: "brenna_kestrel", kind: "trusted_watch" }] },
        },
      ],
    },
  ],
}

const EMBERFORGE_MAIN: QuestDef = {
  id: "ql_main_emberforge_heart",
  title: "Heart of the Crucible",
  kind: "main",
  regionId: "emberforge",
  summary: "Daren Ember says the crucible can break a crown that drinks memory, if someone will stand the heat.",
  prerequisites: [{ type: "quest_complete", questId: "ql_main_frosthold_oath" }],
  startWhen: { type: "visit", locationId: "loc_ef_forge_hearth" },
  startStepId: "hearth_bargain",
  rewards: {
    xp: 300,
    gold: 100,
    text: "The ember cuff stays hot. The forge remembers who fed it.",
    items: ["i_ef_ember_cuff"],
    flags: ["ql_emberforge_heart_done", "unlock_silkwood"],
    bond: [{ npcId: "daren_ember", kind: "shared_work" }],
  },
  steps: [
    {
      id: "hearth_bargain",
      title: "Forge hearth",
      journalText: "Speak with Daren Ember at the forge hearth about the crucible heart.",
      locationId: "loc_ef_forge_hearth",
      npcIds: ["daren_ember"],
      completeWhen: { type: "talk", npcId: "daren_ember" },
      next: ["terrace_heart"],
    },
    {
      id: "terrace_heart",
      title: "Magma terrace",
      journalText: "Take the crucible heart from the magma terrace before the pact claims it.",
      locationId: "loc_ef_magma_terrace",
      completeWhen: { type: "have_item", itemId: "i_boss_crucible_heart" },
      next: [],
    },
  ],
}

const SILKWOOD_MAIN: QuestDef = {
  id: "ql_main_silkwood_path",
  title: "The Path That Chooses",
  kind: "main",
  regionId: "silkwood",
  summary: "Rowan says the Silkwood shifts for the worthy. A briar court is already wearing someone else's face.",
  prerequisites: [{ type: "quest_complete", questId: "ql_main_emberforge_heart" }],
  startWhen: { type: "visit", locationId: "loc_sw_forest_edge" },
  startStepId: "edge_warning",
  rewards: {
    xp: 280,
    gold: 60,
    text: "The silk cloak settles. The path lets you leave with your own face.",
    items: ["i_sw_silk_cloak"],
    flags: ["ql_silkwood_path_done", "unlock_ashbound"],
    bond: [{ npcId: "rowan_silk", kind: "guided" }],
  },
  steps: [
    {
      id: "edge_warning",
      title: "Forest edge",
      journalText: "Meet Rowan at the Silkwood edge and learn which path is a lie.",
      locationId: "loc_sw_forest_edge",
      npcIds: ["rowan_silk"],
      completeWhen: { type: "talk", npcId: "rowan_silk" },
      next: ["briar_face"],
    },
    {
      id: "briar_face",
      title: "Briar court",
      journalText: "At the briar court, unmask the predator or follow Sylva's quieter path.",
      locationId: "loc_sw_briar_court",
      npcIds: ["rowan_silk", "sylva_thorn"],
      completeWhen: { type: "choice", decisionId: "briar_face" },
      next: {
        branch: "briar_face",
        options: { unmask: [], follow_sylva: [] },
      },
      choices: [
        {
          branch: "unmask",
          text: "Unmask the briar predator in front of the court",
          flags: ["ql_unmasked_briar"],
        },
        {
          branch: "follow_sylva",
          text: "Follow Sylva Thorn's quieter path out",
          flags: ["ql_followed_sylva"],
          reward: { bond: [{ npcId: "sylva_thorn", kind: "trusted_path" }] },
        },
      ],
    },
  ],
}

const ASHBOUND_MAIN: QuestDef = {
  id: "ql_main_ashbound_diadem",
  title: "The Diadem at Cinderwatch",
  kind: "main",
  regionId: "ashbound_marches",
  summary: "Garrick holds Cinderwatch. The Hollow Crown's diadem is walking the ridge with Vespera.",
  prerequisites: [{ type: "quest_complete", questId: "ql_main_silkwood_path" }],
  startWhen: { type: "visit", locationId: "loc_am_cinderwatch" },
  startStepId: "cinder_brief",
  rewards: {
    xp: 400,
    gold: 150,
    text: "The diadem is cracked. Eldoria keeps the names you carried this far.",
    items: ["i_boss_vespera_diadem"],
    flags: ["ql_ashbound_diadem_done"],
    bond: [{ npcId: "garrick_ash", kind: "stood_the_ridge" }],
  },
  steps: [
    {
      id: "cinder_brief",
      title: "Cinderwatch",
      journalText: "Take Garrick's brief at Cinderwatch before the ridge goes dark.",
      locationId: "loc_am_cinderwatch",
      npcIds: ["garrick_ash"],
      completeWhen: { type: "talk", npcId: "garrick_ash" },
      next: ["break_diadem"],
    },
    {
      id: "break_diadem",
      title: "Break the diadem",
      journalText: "Defeat Vespera on the Hollow Dais and crack the diadem that drinks names.",
      locationId: "loc_am_hollow_dais",
      completeWhen: { type: "defeat", targetId: "boss_vespera" },
      next: [],
    },
  ],
}

/** Ordered main questline. Rivervale's chapter is the slice quest. */
export const QUESTLINE_MAIN_QUESTS: QuestDef[] = [
  HARBOR_MAIN,
  SLICE_MAIN_QUEST,
  LLERIVALEN_MAIN,
  SILVERGALE_MAIN,
  FROSTHOLD_MAIN,
  EMBERFORGE_MAIN,
  SILKWOOD_MAIN,
  ASHBOUND_MAIN,
]
