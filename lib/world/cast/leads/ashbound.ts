import type { CastLeadProfile } from "@/lib/world/cast/types"
import { arc, milestones } from "@/lib/world/cast/leads/helpers"

export const ASHBOUND_ROMANCE_LEADS: CastLeadProfile[] = [
  {
    id: "garrick_ash",
    name: "Captain Garrick Vance",
    age: 35,
    gender: "man",
    pronouns: "he/him",
    species: "Werewolf",
    region: "The Ashbound Marches",
    archetype: "Mercenary Captain",
    role: "Ashbound mercenary captain",
    look: "Weathered jaw, oiled leather war-coat, scarred forearms, wolf-gold eyes",
    voice: "gruff, pragmatic, tender behind armor",
    personality: "Gruff, pragmatic, fiercely tender behind the armor",
    want: "Keep his company alive and break Commander Venn's war contract",
    traits: ["captain", "werewolf", "protector"],
    romanceable: true,
    giftTaste: {
      loved: ["i_am_war_draught", "i_rv_spiced_draught"],
      liked: ["i_harbor_lantern", "i_fh_iron_ring"],
      disliked: ["i_court_perfume"],
      hated: ["i_forged_seal_rubbing"],
    },
    schedule: [
      { bands: "dawn–night", locationId: "loc_cinderwatch_camp" },
      { bands: "dawn–night", locationId: "loc_ashbound_ridge" },
    ],
    romanceArc: arc(
      "Hold the Line",
      [
        "Reach friend",
        "Earn his squad's respect (DC 15)",
        "Patch his ribs after a skirmish (spark)",
        "Turn his company against the Crown conspirator",
        "Eve-of-siege vow",
      ],
      "Pulled into his tent out of red dust, forehead pressed to yours",
      "beloved",
      "Quiet dawn in Cinderwatch after the Crown falls",
    ),
    milestoneStages: milestones(),
  },
]