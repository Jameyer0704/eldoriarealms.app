import type { LibraryQuest } from "@/lib/content/library"

/** 24 quest lines — three objectives each. */
export const QUESTS: LibraryQuest[] = [
  {
    kind: "quest",
    id: "rivervale_lantern_debt",
    name: "Lantern Bridge Debt",
    sensory: "Toll chalk shows a name paid twice while the ledger forgot once.",
    mechanical: "Read the toll slate the mist has not scoured.",
    regionId: "rivervale",
    objectives: [
      {
        id: "rivervale_lantern_debt_1",
        text: "Read the toll slate the mist has not scoured."
      },
      {
        id: "rivervale_lantern_debt_2",
        text: "Ask Gran Hesk which coin came up blank."
      },
      {
        id: "rivervale_lantern_debt_3",
        text: "Match the blank coin to a handshake on the bridge."
      }
    ]
  },
  {
    kind: "quest",
    id: "rivervale_cellar_letters",
    name: "Cellar Letter Run",
    sensory: "Apple rot and ink hide behind the same loose brick.",
    mechanical: "Lift the brick behind the third cider cask.",
    regionId: "rivervale",
    objectives: [
      {
        id: "rivervale_cellar_letters_1",
        text: "Lift the brick behind the third cider cask."
      },
      {
        id: "rivervale_cellar_letters_2",
        text: "Carry the packet to the Lantern Bridge without opening it."
      },
      {
        id: "rivervale_cellar_letters_3",
        text: "Burn the wrapper if Crown riders follow your steps."
      }
    ]
  },
  {
    kind: "quest",
    id: "hollow_names",
    name: "Hollow Names List",
    sensory: "A ribbon name fades thread by thread in cellar damp.",
    mechanical: "Copy the fading name before the ink drinks it.",
    regionId: "rivervale",
    objectives: [
      {
        id: "hollow_names_1",
        text: "Copy the fading name before the ink drinks it."
      },
      {
        id: "hollow_names_2",
        text: "Show the copy to Prior Aldrin at the mill stairs."
      },
      {
        id: "hollow_names_3",
        text: "Ride the lower ferry toward Llerivalen with the slate sealed."
      }
    ]
  },
  {
    kind: "quest",
    id: "llerivalen_mask_message",
    name: "Mask on the Chair",
    sensory: "Velvet holds a cheekprint that does not match any guest.",
    mechanical: "Fetch the chair mask before the gallery opens.",
    regionId: "llerivalen",
    objectives: [
      {
        id: "llerivalen_mask_message_1",
        text: "Fetch the chair mask before the gallery opens."
      },
      {
        id: "llerivalen_mask_message_2",
        text: "Compare the cheekprint to the guest list Seraphine carries."
      },
      {
        id: "llerivalen_mask_message_3",
        text: "Leave a blank mask to answer the sender."
      }
    ]
  },
  {
    kind: "quest",
    id: "llerivalen_debt_slate",
    name: "Debt Slate Copy",
    sensory: "Marble chill keeps wax from setting on a hurried debt.",
    mechanical: "Transcribe the slate in the masked gallery alcove.",
    regionId: "llerivalen",
    objectives: [
      {
        id: "llerivalen_debt_slate_1",
        text: "Transcribe the slate in the masked gallery alcove."
      },
      {
        id: "llerivalen_debt_slate_2",
        text: "Hide the copy inside a fan case."
      },
      {
        id: "llerivalen_debt_slate_3",
        text: "Deliver the case to the river clerks at dusk."
      }
    ]
  },
  {
    kind: "quest",
    id: "llerivalen_gallery_laugh",
    name: "Gallery Late Laugh",
    sensory: "A laugh lands two beats late where mirrors refuse faces.",
    mechanical: "Stand at the left mirror when the music pauses.",
    regionId: "llerivalen",
    objectives: [
      {
        id: "llerivalen_gallery_laugh_1",
        text: "Stand at the left mirror when the music pauses."
      },
      {
        id: "llerivalen_gallery_laugh_2",
        text: "Watch who adjusts their mask after the late laugh."
      },
      {
        id: "llerivalen_gallery_laugh_3",
        text: "Mark that guest on Seraphine's catalog card."
      }
    ]
  },
  {
    kind: "quest",
    id: "silvergale_vault_shard",
    name: "Vault Shard Trail",
    sensory: "Salt wind whistles through a hasp scored by silver tools.",
    mechanical: "Pick up the shard splinter below the vault stairs.",
    regionId: "silvergale",
    objectives: [
      {
        id: "silvergale_vault_shard_1",
        text: "Pick up the shard splinter below the vault stairs."
      },
      {
        id: "silvergale_vault_shard_2",
        text: "Ask Lyra which index page was torn."
      },
      {
        id: "silvergale_vault_shard_3",
        text: "Seal the shard inside Concord wax at the harbor office."
      }
    ]
  },
  {
    kind: "quest",
    id: "silvergale_fog_channel",
    name: "Fog Channel Chart",
    sensory: "Fog eats pier numbers unless a pilot whistle answers.",
    mechanical: "Sound the pilot whistle at the ropewalk post.",
    regionId: "silvergale",
    objectives: [
      {
        id: "silvergale_fog_channel_1",
        text: "Sound the pilot whistle at the ropewalk post."
      },
      {
        id: "silvergale_fog_channel_2",
        text: "Mark the safe channel on a tide-flat chart."
      },
      {
        id: "silvergale_fog_channel_3",
        text: "Guide one skiff through before the bell changes watch."
      }
    ]
  },
  {
    kind: "quest",
    id: "tide_letter",
    name: "Tide Letter Promise",
    sensory: "Wax on the tide letter tastes of salt and orchard rain.",
    mechanical: "Steal the tide letter from the harbor sleeve unopened.",
    regionId: "rivervale",
    objectives: [
      {
        id: "tide_letter_1",
        text: "Steal the tide letter from the harbor sleeve unopened."
      },
      {
        id: "tide_letter_2",
        text: "Read it only under Lantern Bridge where both banks watch."
      },
      {
        id: "tide_letter_3",
        text: "Deliver the named addressee to Silvergale pilots."
      }
    ]
  },
  {
    kind: "quest",
    id: "frosthold_exile_proof",
    name: "Exile Proof Line",
    sensory: "Ice wall names flake when honor oaths get reheated.",
    mechanical: "Chip the false accusation line from the ice wall.",
    regionId: "frosthold",
    objectives: [
      {
        id: "frosthold_exile_proof_1",
        text: "Chip the false accusation line from the ice wall."
      },
      {
        id: "frosthold_exile_proof_2",
        text: "Carry the flake to Greta Rime's hearth without melting it."
      },
      {
        id: "frosthold_exile_proof_3",
        text: "Hang the flake where Theron can read it at dawn."
      }
    ]
  },
  {
    kind: "quest",
    id: "frosthold_rime_patrol",
    name: "Rime Patrol Promise",
    sensory: "Snow mute swallows shouts unless the patrol uses flags.",
    mechanical: "Tie the honor flag on the glacier lip post.",
    regionId: "frosthold",
    objectives: [
      {
        id: "frosthold_rime_patrol_1",
        text: "Tie the honor flag on the glacier lip post."
      },
      {
        id: "frosthold_rime_patrol_2",
        text: "Walk the safe holes Signe marked with blue chalk."
      },
      {
        id: "frosthold_rime_patrol_3",
        text: "Bring one refugee through without torch smoke."
      }
    ]
  },
  {
    kind: "quest",
    id: "frosthold_ash_road",
    name: "Ash Road Flare",
    sensory: "Ash smear shows a boot that never belonged to exiles.",
    mechanical: "Light one ash flare where the boot print stops.",
    regionId: "frosthold",
    objectives: [
      {
        id: "frosthold_ash_road_1",
        text: "Light one ash flare where the boot print stops."
      },
      {
        id: "frosthold_ash_road_2",
        text: "Follow the flare shadow to the snare line."
      },
      {
        id: "frosthold_ash_road_3",
        text: "Cut only the snare meant for people, not hares."
      }
    ]
  },
  {
    kind: "quest",
    id: "emberforge_blade_song",
    name: "Blade Song Mold",
    sensory: "Quench steam curls like a score around a half-finished mold.",
    mechanical: "Pull the memory blade mold from the slag cooling rack.",
    regionId: "emberforge",
    objectives: [
      {
        id: "emberforge_blade_song_1",
        text: "Pull the memory blade mold from the slag cooling rack."
      },
      {
        id: "emberforge_blade_song_2",
        text: "File the rune Torin drew without breaking the song."
      },
      {
        id: "emberforge_blade_song_3",
        text: "Cool the mold in Ava's basin when the Ember Pact knocks."
      }
    ]
  },
  {
    kind: "quest",
    id: "emberforge_pact_door",
    name: "Pact Door Latch",
    sensory: "Coalhand chalk marks a door the Pact thinks it owns.",
    mechanical: "Remove the Pact chalk from the forge side door.",
    regionId: "emberforge",
    objectives: [
      {
        id: "emberforge_pact_door_1",
        text: "Remove the Pact chalk from the forge side door."
      },
      {
        id: "emberforge_pact_door_2",
        text: "Install Ness's latch before second bell."
      },
      {
        id: "emberforge_pact_door_3",
        text: "Stand watch while Daren finishes one honest strike."
      }
    ]
  },
  {
    kind: "quest",
    id: "emberforge_heat_debt",
    name: "Heat Debt Tin",
    sensory: "Heat debt tins rattle when a promise is overdue.",
    mechanical: "Collect the rattling tin from Grim's coal bench.",
    regionId: "emberforge",
    objectives: [
      {
        id: "emberforge_heat_debt_1",
        text: "Collect the rattling tin from Grim's coal bench."
      },
      {
        id: "emberforge_heat_debt_2",
        text: "Pay one open promise written on the tin lid."
      },
      {
        id: "emberforge_heat_debt_3",
        text: "Return the tin to Rid before the coals gray."
      }
    ]
  },
  {
    kind: "quest",
    id: "silkwood_story_price",
    name: "Story Price Path",
    sensory: "Moss remembers footsteps that never paid their story.",
    mechanical: "Walk the path behind Marrow without speaking.",
    regionId: "silkwood",
    objectives: [
      {
        id: "silkwood_story_price_1",
        text: "Walk the path behind Marrow without speaking."
      },
      {
        id: "silkwood_story_price_2",
        text: "Leave a true story at the root bowl."
      },
      {
        id: "silkwood_story_price_3",
        text: "Take the grin charm only if the forest nods."
      }
    ]
  },
  {
    kind: "quest",
    id: "silkwood_sap_guide",
    name: "Sap Guide Trail",
    sensory: "Sap beads mark a turn tourists never see.",
    mechanical: "Tap the marked birch with Lark's glass.",
    regionId: "silkwood",
    objectives: [
      {
        id: "silkwood_sap_guide_1",
        text: "Tap the marked birch with Lark's glass."
      },
      {
        id: "silkwood_sap_guide_2",
        text: "Follow sap dots to the thorn gate."
      },
      {
        id: "silkwood_sap_guide_3",
        text: "Close the gate so Cole's cut heals before moonrise."
      }
    ]
  },
  {
    kind: "quest",
    id: "silkwood_grin_debt",
    name: "Grin Debt Trade",
    sensory: "Tooth marks on a belt say someone owes a smile.",
    mechanical: "Find Uma's scored story belt by the listening cup.",
    regionId: "silkwood",
    objectives: [
      {
        id: "silkwood_grin_debt_1",
        text: "Find Uma's scored story belt by the listening cup."
      },
      {
        id: "silkwood_grin_debt_2",
        text: "Trade a grin charm for the name on the belt."
      },
      {
        id: "silkwood_grin_debt_3",
        text: "Burn the belt scrap if the name is Crown-taken."
      }
    ]
  },
  {
    kind: "quest",
    id: "ashbound_contract_line",
    name: "Ashbound Contract Line",
    sensory: "Contract wax smells like blood before the ink dries.",
    mechanical: "Read the contract aloud in Venn's tent flap light.",
    regionId: "ashbound_marches",
    objectives: [
      {
        id: "ashbound_contract_line_1",
        text: "Read the contract aloud in Venn's tent flap light."
      },
      {
        id: "ashbound_contract_line_2",
        text: "Cross out the clause that drafts children."
      },
      {
        id: "ashbound_contract_line_3",
        text: "Witness Mae Border's rifle stay shouldered."
      }
    ]
  },
  {
    kind: "quest",
    id: "ashbound_scar_map",
    name: "Scar Map March",
    sensory: "Scar chalk maps a pass the company has not earned.",
    mechanical: "Copy Dax's scar map onto company linen.",
    regionId: "ashbound_marches",
    objectives: [
      {
        id: "ashbound_scar_map_1",
        text: "Copy Dax's scar map onto company linen."
      },
      {
        id: "ashbound_scar_map_2",
        text: "Walk the pass once without horn call."
      },
      {
        id: "ashbound_scar_map_3",
        text: "Erase the map if border riders spot your dust."
      }
    ]
  },
  {
    kind: "quest",
    id: "ashbound_border_water",
    name: "Border Water Truce",
    sensory: "Dust chokes throats unless the truce tin gets shared.",
    mechanical: "Fill the truce tin at the border seep.",
    regionId: "ashbound_marches",
    objectives: [
      {
        id: "ashbound_border_water_1",
        text: "Fill the truce tin at the border seep."
      },
      {
        id: "ashbound_border_water_2",
        text: "Offer water to Ira before anyone sounds a horn."
      },
      {
        id: "ashbound_border_water_3",
        text: "Mark the seep stones so Garr's roster can find them."
      }
    ]
  },
  {
    kind: "quest",
    id: "march_horn",
    name: "March Horn Echo",
    sensory: "Horn echo returns wrong when war has already been bought.",
    mechanical: "Borrow Ira's mouthpiece without sounding it.",
    regionId: "rivervale",
    objectives: [
      {
        id: "march_horn_1",
        text: "Borrow Ira's mouthpiece without sounding it."
      },
      {
        id: "march_horn_2",
        text: "Carry it to the Ashbound line by back roads."
      },
      {
        id: "march_horn_3",
        text: "Blow once at dusk only if Commander Venn orders silence."
      }
    ]
  },
  {
    kind: "quest",
    id: "llerivalen_crown_listen",
    name: "Crown Listen Draft",
    sensory: "A draft under the salon door carries a name half spoken.",
    mechanical: "Hold a cup to the salon door during rehearsal.",
    regionId: "llerivalen",
    objectives: [
      {
        id: "llerivalen_crown_listen_1",
        text: "Hold a cup to the salon door during rehearsal."
      },
      {
        id: "llerivalen_crown_listen_2",
        text: "Write the half name on debt slate scrap."
      },
      {
        id: "llerivalen_crown_listen_3",
        text: "Hide the scrap inside Corin's broken fan rib."
      }
    ]
  },
  {
    kind: "quest",
    id: "silvergale_concord_oath",
    name: "Concord Oath Buoy",
    sensory: "A buoy rope hums when Concord oaths are broken nearby.",
    mechanical: "Moor beside the humming buoy after fog.",
    regionId: "silvergale",
    objectives: [
      {
        id: "silvergale_concord_oath_1",
        text: "Moor beside the humming buoy after fog."
      },
      {
        id: "silvergale_concord_oath_2",
        text: "Recite the pilot oath Tamsin uses at ropewalk."
      },
      {
        id: "silvergale_concord_oath_3",
        text: "Cut the rope if the hum turns to a scream."
      }
    ]
  }
] as LibraryQuest[]

export function lookupQuest(id: string): LibraryQuest | undefined {
  return QUESTS.find((q) => q.id === id)
}
