import type { QuestKind, QuestPrerequisite } from "@/lib/game/quests/types"

/** Metadata index for the cross-region quest library (full steps live in loaders or `library-quests`). */
export interface QuestLibraryIndexEntry {
  id: string
  title: string
  kind: QuestKind
  regionId: string
  chapterMin?: number
  prerequisites?: QuestPrerequisite[]
  rumourFlags?: string[]
}

export const QUEST_LIBRARY_INDEX: QuestLibraryIndexEntry[] = [
  {
    id: "q_rv_bridge_ledger",
    title: "Ink on the Lantern Bridge",
    kind: "main",
    regionId: "rivervale",
    chapterMin: 3,
    prerequisites: [
      { type: "flag", flag: "manor_pact" },
      { type: "quest_complete", questId: "q_names_that_fade" },
    ],
    rumourFlags: ["rumour_rv_ink_bridge"],
  },
  {
    id: "q_rv_kael_debt",
    title: "The Price of the Flagon",
    kind: "romance",
    regionId: "rivervale",
    chapterMin: 3,
  },
  {
    id: "q_rv_isyra_veils",
    title: "Names in the Cellar",
    kind: "faction",
    regionId: "rivervale",
    chapterMin: 3,
  },
  {
    id: "q_ll_glass_masquerade",
    title: "The Glass Masquerade",
    kind: "main",
    regionId: "llerivalen",
    chapterMin: 4,
  },
  {
    id: "q_ll_sera_catalogue",
    title: "The Unmade List",
    kind: "romance",
    regionId: "llerivalen",
    chapterMin: 4,
  },
  {
    id: "q_ll_crown_favor",
    title: "Velvet & Wax",
    kind: "faction",
    regionId: "llerivalen",
    chapterMin: 4,
  },
  {
    id: "q_sg_vault_shard",
    title: "The Erased Bloodline",
    kind: "main",
    regionId: "silvergale",
    chapterMin: 5,
  },
  {
    id: "q_sg_lyra_echoes",
    title: "Starlight & Ash",
    kind: "faction",
    regionId: "silvergale",
    chapterMin: 5,
  },
  {
    id: "q_fh_wolf_oath",
    title: "Wolf-Oaths in the Snow",
    kind: "main",
    regionId: "frosthold",
    chapterMin: 6,
  },
  {
    id: "q_fh_theron_name",
    title: "The Village He Spared",
    kind: "romance",
    regionId: "frosthold",
    chapterMin: 6,
  },
  {
    id: "q_ef_cindervow",
    title: "The Blade That Remembers",
    kind: "main",
    regionId: "emberforge",
    chapterMin: 7,
  },
  {
    id: "q_ef_daren_crucible",
    title: "Heat of the Forge",
    kind: "faction",
    regionId: "emberforge",
    chapterMin: 7,
  },
  {
    id: "q_sw_story_price",
    title: "The Price of a Story",
    kind: "main",
    regionId: "silkwood",
    chapterMin: 8,
  },
  {
    id: "q_sw_marrow_lanterns",
    title: "Paths That Shift",
    kind: "world",
    regionId: "silkwood",
    chapterMin: 8,
  },
  {
    id: "q_am_cinderwatch",
    title: "War Drums at Cinderwatch",
    kind: "main",
    regionId: "ashbound_marches",
    chapterMin: 9,
  },
  {
    id: "q_am_hollow_crown",
    title: "The Hollow Crown",
    kind: "main",
    regionId: "ashbound_marches",
    chapterMin: 10,
  },
  {
    id: "q_am_venn_contract",
    title: "Blood & Charter",
    kind: "faction",
    regionId: "ashbound_marches",
    chapterMin: 9,
  },
  {
    id: "q_daily_letters",
    title: "Whispers at Dusk",
    kind: "repeatable",
    regionId: "harbor_estuary",
    rumourFlags: ["rumour_daily_whispers"],
  },
  {
    id: "q_daily_hearth",
    title: "A Quiet Hour",
    kind: "repeatable",
    regionId: "harbor_estuary",
    rumourFlags: ["rumour_quiet_hearth"],
  },
]

export function libraryIndexById(id: string): QuestLibraryIndexEntry | undefined {
  return QUEST_LIBRARY_INDEX.find((e) => e.id === id)
}