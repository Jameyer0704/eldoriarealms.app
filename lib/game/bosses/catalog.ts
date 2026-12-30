import type { BossDef, BossTelegraph } from "./types"

function tg(
  partial: Omit<BossTelegraph, "durationMs"> & { durationMs?: number },
): BossTelegraph {
  return {
    ...partial,
    durationMs: partial.durationMs ?? 800,
  }
}

export const BOSS_HARBOR_BAILIFF_VANE: BossDef = {
  id: "boss-harbor-bailiff-vane",
  slug: "harbor-bailiff-vane",
  name: "Harbor Bailiff Vane",
  epithet: "The Tide-Collector",
  act: "Act I, Ch 2",
  location: "Harbor Vaults",
  lore: "The Crown's harbor enforcer who forged Lord Cael Maren's wax seal and drowned witnesses under Lantern Quay.",
  ac: 14,
  hpMax: 48,
  attackBonus: 4,
  damageExpr: "1d8+2",
  phaseMode: 2,
  artSlug: "vane",
  dropItemIds: ["i_hollow_crown_signet"],
  storyFlags: ["boss_vane_done"],
  romanceTie:
    "Harbor partner fights beside you; defending them grants defended (+1 affinity, +1 trust, −1 tension).",
  phases: [
    {
      phase: 1,
      name: "Iron Ledger",
      telegraph: tg({
        id: "vane-winch-rattle",
        label: "Winch rattles",
        shape: "circle",
        windup: "Vane swings a weighted bronze chain-hook.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary: "DC 12 Dex dodge or 1d8+2 damage.",
      weaknesses: [
        {
          id: "vane-dodge",
          description: "Dodge the chain-hook",
          counterStances: ["wit"],
          counterHint: "DC 12 Dexterity to slip the hook.",
        },
      ],
      matureViolenceNote:
        "Chain-hook tears leather and gouges collarbone; finisher pins his gauntlet to pier timbers.",
    },
    {
      phase: 2,
      name: "Rising Tide",
      telegraph: tg({
        id: "vane-floodgate",
        label: "Floodgate surges",
        shape: "full",
        durationMs: 1000,
        windup: "Knee-deep water floods the vault; movement checks +2 DC.",
        recommendedStances: ["wit"],
      }),
      attackSummary: "Flooded vault; movement +2 DC.",
      weaknesses: [
        {
          id: "vane-jam-winch",
          description: "Jam the winch",
          counterStances: ["wit"],
          counterHint:
            "DC 13 Athletics or Starweaving jams the winch; drop a harbor lantern for 2d6 bonus damage.",
        },
      ],
    },
  ],
}

/** Sage batch-03 id: boss-lord-inquisitor-malcor */
export const BOSS_LORD_INQUISITOR_MALCOR: BossDef = {
  id: "boss-lord-inquisitor-malcor",
  slug: "lord-inquisitor-malcor",
  name: "Lord-Inquisitor Malcor",
  epithet: "The Ink-Warden",
  act: "Act II, Ch 4",
  location: "The Sunken Court",
  lore: "Keeper of the Privy Vault who harvests living memories into black-gold ink for Queen Vespera.",
  ac: 15,
  hpMax: 72,
  attackBonus: 5,
  damageExpr: "2d6",
  phaseMode: 3,
  artSlug: "malcor",
  dropItemIds: ["i_boss_ink_signet"],
  storyFlags: ["boss_malcor_done"],
  romanceTie:
    "After the masquerade waltz; Seraphine or your partner slashes curtain rigging to cut Malcor's chandelier lines.",
  phases: [
    {
      phase: 1,
      name: "Gilded Etiquette",
      telegraph: tg({
        id: "malcor-memory-ink",
        label: "Blade dips in ink",
        shape: "line",
        windup: "Malcor dips his hollow-needle rapier in black memory-ink.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary: "DC 13 Dex or AC; hollow-needle rapier.",
      weaknesses: [
        {
          id: "malcor-parry",
          description: "Parry the rapier",
          counterStances: ["risk", "wit"],
          counterHint: "DC 13 Dexterity or match AC.",
        },
      ],
      matureViolenceNote:
        "Ballroom glass rains; rapier leaves crimson ribbons across silk.",
    },
    {
      phase: 2,
      name: "Stolen Names",
      telegraph: tg({
        id: "malcor-phantoms",
        label: "Ink-phantoms rise",
        shape: "cone",
        durationMs: 1100,
        windup: "Phantoms wear the faces of erased nobles.",
        recommendedStances: ["wit", "heart"],
      }),
      attackSummary: "DC 14 Wisdom save or lose 1 spell slot / 2d6 psychic.",
      weaknesses: [
        {
          id: "malcor-shatter-phantoms",
          description: "Shatter ink-phantoms",
          counterStances: ["wit", "heart"],
          counterHint: "Orren's Starlight Alignment or DC 14 Insight shatters the phantoms.",
          duetSpellId: "duet_starlight_alignment",
        },
      ],
    },
    {
      phase: 3,
      name: "The Unmaking Quill",
      telegraph: tg({
        id: "malcor-unmaking",
        label: "Quill unwrites your name",
        shape: "full",
        durationMs: 1200,
        windup: "Malcor carves your true name out of the air.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary:
        "DC 15 Arcana/Persuasion or Attack interrupt before 2 turns expire.",
      weaknesses: [
        {
          id: "malcor-interrupt-quill",
          description: "Interrupt the quill",
          counterStances: ["risk", "wit"],
          counterHint: "Attack or DC 15 Arcana/Persuasion before two turns pass.",
        },
      ],
    },
  ],
}

export const BOSS_GENERAL_KORR: BossDef = {
  id: "boss-general-korr",
  slug: "general-korr",
  name: "General Korr",
  epithet: "The Frost-Hound Regent",
  act: "Act III, Ch 6",
  location: "Blackmere Castle",
  lore: "Butcher who framed Theron Ashvein for refusing to burn a border village.",
  ac: 16,
  hpMax: 90,
  attackBonus: 6,
  damageExpr: "2d8",
  phaseMode: 2,
  artSlug: "korr",
  dropItemIds: ["i_boss_wolf_mantle"],
  storyFlags: ["boss_korr_done"],
  romanceTie:
    "Theron's nemesis; letting Theron strike the disarming blow unlocks his confidant/beloved oath.",
  phases: [
    {
      phase: 1,
      name: "Iron Shieldwall",
      telegraph: tg({
        id: "korr-halberd-sweep",
        label: "Halberd sweeps",
        shape: "line",
        windup: "Frost-bitten halberd sweeps low.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary: "DC 14 Str/Dex or 2d8+3 damage + knocked prone.",
      weaknesses: [
        {
          id: "korr-brace",
          description: "Brace or slip the sweep",
          counterStances: ["wit"],
          counterHint: "DC 14 Strength or Dexterity.",
        },
      ],
    },
    {
      phase: 2,
      name: "Wolf-Winter Fury",
      telegraph: tg({
        id: "korr-braziers",
        label: "Braziers shatter",
        shape: "cone",
        durationMs: 1000,
        windup: "War-hounds and biting snowstorm; −1 ranged unless countered.",
        recommendedStances: ["wit", "risk"],
      }),
      attackSummary: "Snowstorm penalty on ranged rolls.",
      weaknesses: [
        {
          id: "korr-parapet",
          description: "Knock Korr off the parapet",
          counterStances: ["wit", "risk"],
          counterHint: "Emberforging heat or DC 15 Athletics to knock him from the wall.",
        },
      ],
    },
  ],
}

export const BOSS_ARCH_ARTIFICER_SOLA: BossDef = {
  id: "boss-arch-artificer-sola",
  slug: "arch-artificer-sola",
  name: "Arch-Artificer Sola",
  epithet: "The Crucible Matron",
  act: "Act III, Ch 7",
  location: "Ironspire Crucible",
  lore: "Master of the Ember Pact who tries to seize Cindervow from Daren's forge.",
  ac: 17,
  hpMax: 96,
  attackBonus: 7,
  damageExpr: "2d8",
  phaseMode: 3,
  artSlug: "sola",
  dropItemIds: ["i_boss_crucible_heart", "i_leg_cindervow"],
  storyFlags: ["boss_sola_done"],
  romanceTie: "Daren tempers Cindervow mid-fight and tosses it to you in Phase 3.",
  phases: [
    {
      phase: 1,
      name: "Molten Rigging",
      telegraph: tg({
        id: "sola-slag-arc",
        label: "Slag arc incoming",
        shape: "cone",
        windup: "Brass exo-gauntlets hurl molten slag.",
        recommendedStances: ["wit"],
      }),
      attackSummary: "DC 14 Dex or 2d8 fire.",
      weaknesses: [
        {
          id: "sola-dodge-slag",
          description: "Dodge slag",
          counterStances: ["wit"],
          counterHint: "DC 14 Dexterity.",
        },
      ],
    },
    {
      phase: 2,
      name: "Crucible Vent",
      telegraph: tg({
        id: "sola-lava-vent",
        label: "Lava vents open",
        shape: "full",
        durationMs: 900,
        windup: "Room heats; 1d6 fire/turn unless cooled.",
        recommendedStances: ["wit"],
      }),
      attackSummary: "Ambient 1d6 fire unless valves shut.",
      weaknesses: [
        {
          id: "sola-cooling-valves",
          description: "Slam cooling valves",
          counterStances: ["wit"],
          counterHint: "Tidecraft mist or DC 15 Investigation to slam valves.",
        },
      ],
    },
    {
      phase: 3,
      name: "Overloaded Core",
      telegraph: tg({
        id: "sola-white-core",
        label: "Core overload",
        shape: "circle",
        durationMs: 700,
        windup: "Rune-core white-hot; +1d8 fire but AC drops to 13.",
        recommendedStances: ["risk"],
      }),
      attackSummary: "High-risk race: extra fire damage, AC 13.",
      weaknesses: [
        {
          id: "sola-rush-core",
          description: "Press while AC is low",
          counterStances: ["risk"],
          counterHint: "Strike before the core stabilizes.",
        },
      ],
    },
  ],
}

export const BOSS_SYLPHIRA: BossDef = {
  id: "boss-briar-queen-sylphira",
  slug: "briar-queen-sylphira",
  name: "Sylphira",
  epithet: "The Briar Queen",
  act: "Act III, Ch 8",
  location: "Silkwood Canopy",
  lore: "Ancient fae sovereign who feeds on forgotten lovers and traps travelers in painless illusions.",
  ac: 15,
  hpMax: 88,
  attackBonus: 5,
  damageExpr: "2d8",
  phaseMode: 2,
  artSlug: "sylphira",
  dropItemIds: ["i_boss_briar_thorn"],
  storyFlags: ["boss_briar_done"],
  romanceTie:
    "Spotting the false love interest proves how deeply you know your partner (+2 trust, beloved blessing).",
  phases: [
    {
      phase: 1,
      name: "The Velvet Mirage",
      telegraph: tg({
        id: "sylphira-mirage",
        label: "A familiar voice calls",
        shape: "circle",
        durationMs: 1000,
        windup: "She wears your love interest's face and offers a painless dream.",
        recommendedStances: ["wit", "heart"],
      }),
      attackSummary: "DC 15 Insight/Wisdom to break glamour via partner tells.",
      weaknesses: [
        {
          id: "sylphira-spot-tell",
          description: "Spot the glamour tell",
          counterStances: ["wit"],
          counterHint: "DC 15 Insight/Wisdom using NpcProfile tells.",
        },
      ],
    },
    {
      phase: 2,
      name: "Thorned Canopy",
      telegraph: tg({
        id: "sylphira-vines",
        label: "Razor-vines lash",
        shape: "line",
        windup: "Black roses and razor-vines ensnare.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary: "DC 15 Dex/Str or 2d8 slashing; weak to fire (+1d8).",
      weaknesses: [
        {
          id: "sylphira-fire",
          description: "Burn the briars",
          counterStances: ["risk", "wit"],
          counterHint: "Cindervow or Emberforging deals +1d8.",
        },
        {
          id: "sylphira-riddle",
          description: "Outwit via Marrow's riddle",
          counterStances: ["wit"],
          counterHint: "DC 16 Persuasion/Arcana alternate win.",
        },
      ],
    },
  ],
}

export const BOSS_QUEEN_VESPERA: BossDef = {
  id: "boss-queen-vespera",
  slug: "queen-vespera",
  name: "High Queen Vespera",
  epithet: "Vessel of the Hollow Crown",
  act: "Act IV, Ch 10",
  location: "The Sunken Dais",
  lore: "Monarch bound to the Hollow Crown—half-hollowed by stolen memories, terrified of forgetting her name.",
  ac: 17,
  hpMax: 135,
  attackBonus: 7,
  damageExpr: "2d10",
  phaseMode: 3,
  artSlug: "vespera",
  dropItemIds: ["i_boss_vespera_diadem", "i_leg_crown_shard"],
  storyFlags: ["boss_vespera_done"],
  romanceTie:
    "Ultimate showcase for Second Breath and Duet Magic with your beloved at the climax.",
  phases: [
    {
      phase: 1,
      name: "Sovereign's Decree",
      telegraph: tg({
        id: "vespera-lances",
        label: "Memory-lances aim",
        shape: "line",
        windup: "Golden memory-lances and royal ward-shields.",
        recommendedStances: ["risk", "wit"],
      }),
      attackSummary: "DC 15 Dex or 2d10 radiant; wards need DC 16 or Cindervow bypass.",
      weaknesses: [
        {
          id: "vespera-cindervow",
          description: "Bypass ward-shields",
          counterStances: ["risk"],
          counterHint: "Cindervow bypasses shields; else DC 16 attack/spell.",
        },
      ],
    },
    {
      phase: 2,
      name: "The Chorus of the Erased",
      telegraph: tg({
        id: "vespera-chorus",
        label: "Stolen voices scream",
        shape: "full",
        durationMs: 1200,
        windup: "The Crown tries to erase memory of your beloved.",
        recommendedStances: ["heart", "wit"],
      }),
      attackSummary: "DC 16 Wisdom save; +3 if beloved present and speaks your vow.",
      weaknesses: [
        {
          id: "vespera-vow",
          description: "Beloved speaks your vow",
          counterStances: ["heart"],
          counterHint: "Automatic +3 when beloved is present and speaks your vow.",
        },
      ],
    },
    {
      phase: 3,
      name: "Hollow Eclipse",
      telegraph: tg({
        id: "vespera-eclipse",
        label: "Crown cracks gold",
        shape: "full",
        durationMs: 1200,
        windup: "Regalia sheds into blinding cracked gold; all-out clash each turn.",
        recommendedStances: ["risk", "heart"],
      }),
      attackSummary: "DC 16 checks; factions and Duet Magic break the final ward.",
      weaknesses: [
        {
          id: "vespera-duet",
          description: "Duet Magic breaks the ward",
          counterStances: ["heart", "risk"],
          counterHint: "Allied factions + Duet Magic open the three-way ending choice.",
        },
      ],
    },
  ],
}

export const ELDORIA_STORY_BOSSES: BossDef[] = [
  BOSS_HARBOR_BAILIFF_VANE,
  BOSS_LORD_INQUISITOR_MALCOR,
  BOSS_GENERAL_KORR,
  BOSS_ARCH_ARTIFICER_SOLA,
  BOSS_SYLPHIRA,
  BOSS_QUEEN_VESPERA,
]

const byId = new Map(ELDORIA_STORY_BOSSES.map((b) => [b.id, b]))

// Scene files use these shorter aliases. Keep the canonical IDs in saves.
byId.set("boss-malcor", BOSS_LORD_INQUISITOR_MALCOR)
byId.set("boss-high-queen-vespera", BOSS_QUEEN_VESPERA)

export function bossById(id: string): BossDef | undefined {
  return byId.get(id)
}

export function bossPhaseDef(boss: BossDef, phase: 1 | 2 | 3) {
  return boss.phases.find((p) => p.phase === phase)
}