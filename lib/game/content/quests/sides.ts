import type { QuestDef, StepCondition } from "@/lib/game/quests/types"
import { pickQuestVariant, questRng } from "@/lib/game/quests/rng"

export interface SideQuestTemplate {
  id: string
  title: string
  summary: string
  regionId: string
  locations: readonly string[]
  npcs: readonly string[]
  items: readonly string[]
  gold: readonly number[]
}

export const QUESTLINE_SIDE_TEMPLATES: SideQuestTemplate[] = [
  {
    id: "ql_side_harbor_errand",
    title: "A Quiet Errand on the Tide",
    summary: "Someone on the estuary needs a name, a bead, or a word carried before the tide turns.",
    regionId: "harbor_estuary",
    locations: ["loc_harbor_docks", "loc_salt_market", "loc_lantern_lark", "loc_moon_garden"],
    npcs: ["ysra_venn", "miri_lark", "orren_vale", "nerissa_tide"],
    items: ["i_salt_glass_bead", "i_honey_cakes", "i_harbor_lantern", "i_ferry_rope_bracelet"],
    gold: [12, 18, 25, 30, 40, 55],
  },
  {
    id: "ql_side_rivervale_cellar",
    title: "Under the Bung",
    summary: "A cider note in Rivervale is hiding a debt the Crown has not priced yet.",
    regionId: "rivervale",
    locations: ["loc_rv_tarnished_flagon", "loc_rv_cider_cellar", "loc_rv_lantern_bridge"],
    npcs: ["gran_innkeep", "kael_rivervale", "isyra_veil"],
    items: ["i_rv_spiced_draught", "i_rv_cider_locket", "i_rv_veiled_signet"],
    gold: [15, 22, 28, 36],
  },
  {
    id: "ql_side_llerivalen_favor",
    title: "A Favor Behind the Mask",
    summary: "Court favors in Llerivalen are paid in ribbon, perfume, or a name kept off the ledger.",
    regionId: "llerivalen",
    locations: ["loc_ll_masked_gallery", "loc_ll_palace_balcony", "loc_ll_queen_hall"],
    npcs: ["sera_llerivalen", "voss_valen", "calista_vane"],
    items: ["i_ll_masquerade_ribbon", "i_ll_silver_hairpin", "i_court_perfume"],
    gold: [20, 35, 45, 60],
  },
  {
    id: "ql_side_silvergale_memory",
    title: "A Memory Left in the Well",
    summary: "Silvergale's moonwell keeps a memory someone paid to misplace.",
    regionId: "silvergale",
    locations: ["loc_sg_moonwell", "loc_sg_memory_vault", "loc_sg_starfall_stacks"],
    npcs: ["lyra_silvergale", "zephyr_quill", "corvus_ash"],
    items: ["i_sg_star_pendant", "i_sg_vault_prism", "i_brass_star_chart"],
    gold: [18, 26, 34, 48],
  },
  {
    id: "ql_side_frosthold_watch",
    title: "A Watch in the Frost",
    summary: "Frosthold's gate wants a warm hand on a cold oath before dawn.",
    regionId: "frosthold",
    locations: ["loc_fh_wolf_gate", "loc_fh_mead_hall", "loc_fh_battlements"],
    npcs: ["theron_frosthold", "brenna_kestrel", "freya_iron"],
    items: ["i_fh_iron_ring", "i_boss_wolf_mantle", "i_honey_cakes"],
    gold: [16, 24, 33, 42],
  },
  {
    id: "ql_side_emberforge_heat",
    title: "Heat the Bargain",
    summary: "Emberforge bargains are struck while the metal is still bright.",
    regionId: "emberforge",
    locations: ["loc_ef_forge_hearth", "loc_ef_magma_terrace", "loc_ef_ironspire"],
    npcs: ["daren_ember", "sable_marr", "ignis_khor"],
    items: ["i_ef_ember_cuff", "i_ef_star_obsidian", "i_boss_crucible_heart"],
    gold: [22, 31, 44, 58],
  },
  {
    id: "ql_side_silkwood_thread",
    title: "A Thread Through the Wood",
    summary: "The Silkwood offers a path, a cloak, or a warning, and charges for each.",
    regionId: "silkwood",
    locations: ["loc_sw_forest_edge", "loc_sw_shifting_path", "loc_sw_briar_court"],
    npcs: ["rowan_silk", "sylva_thorn", "marrow_silkwood"],
    items: ["i_sw_silk_cloak", "i_boss_briar_thorn", "i_court_perfume"],
    gold: [14, 21, 29, 37],
  },
  {
    id: "ql_side_ashbound_ridge",
    title: "Smoke on the Ridge",
    summary: "The Ashbound ridge needs a message, a draught, or a name carried past the companies.",
    regionId: "ashbound_marches",
    locations: ["loc_am_ridge", "loc_am_cinderwatch", "loc_am_hollow_dais"],
    npcs: ["garrick_ash", "commander_ash", "malakai_veil"],
    items: ["i_am_war_draught", "i_boss_vespera_diadem", "i_leg_cindervow"],
    gold: [25, 40, 55, 70],
  },
]

function objectiveFor(
  kind: "talk" | "collect",
  npcId: string,
  itemId: string,
): StepCondition {
  if (kind === "collect") return { type: "have_item", itemId }
  return { type: "talk", npcId }
}

export function instantiateSideQuest(templateId: string, seed: string): QuestDef {
  const template = QUESTLINE_SIDE_TEMPLATES.find((row) => row.id === templateId)
  if (!template) throw new Error(`Unknown side quest template ${templateId}`)
  const rng = questRng(`${seed}:${template.id}`)
  const locationId = pickQuestVariant(rng, template.locations)
  const npcId = pickQuestVariant(rng, template.npcs)
  const itemId = pickQuestVariant(rng, template.items)
  const gold = pickQuestVariant(rng, template.gold)
  const kind = pickQuestVariant(rng, ["talk", "collect"] as const)
  const stepId = "errand"
  return {
    id: `${template.id}__${seed.replace(/[^a-z0-9]+/gi, "_").toLowerCase()}`,
    title: template.title,
    kind: "world",
    regionId: template.regionId,
    summary: template.summary,
    startWhen: { type: "visit", locationId },
    startStepId: stepId,
    rewards: {
      xp: 40 + gold,
      gold,
      text: `The errand closes at ${locationId.replaceAll("_", " ")}.`,
      items: [itemId],
      bond: [{ npcId, kind: "errand_kept" }],
    },
    steps: [
      {
        id: stepId,
        title: kind === "collect" ? "Carry it home" : "Hear them out",
        journalText:
          kind === "collect"
            ? `Collect ${itemId.replaceAll("_", " ")} for ${npcId.replaceAll("_", " ")}.`
            : `Talk to ${npcId.replaceAll("_", " ")} and finish the errand.`,
        locationId,
        npcIds: [npcId],
        completeWhen: objectiveFor(kind, npcId, itemId),
        next: [],
      },
    ],
  }
}

export function instantiateSideQuests(seed: string): QuestDef[] {
  return QUESTLINE_SIDE_TEMPLATES.map((template) => instantiateSideQuest(template.id, seed))
}
