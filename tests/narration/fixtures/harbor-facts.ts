import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"
import type { NarrationNpcVoice } from "@/lib/game/narration/types"

export const HARBOR_FACTS: AuthoritativeTurnFacts = {
  locationId: "loc_harbor_docks",
  locationLabel: "Harbor Docks",
  timeOfDay: "dusk",
  weather: "salt wind",
  lighting: "dusk",
  inventory: { gained: [], lost: [] },
  questStep: "q_harbor_names_that_fade:read_the_book",
  questObjective: "Read the passenger book before the last ferry",
  interactedNpcId: "ysra_venn",
  presentNpcIds: ["ysra_venn"],
}

export const MANOR_RAIN_FACTS: AuthoritativeTurnFacts = {
  locationId: "loc_maren_manor",
  locationLabel: "Maren Manor",
  timeOfDay: "night",
  weather: "rain",
  lighting: "night",
  inventory: { gained: [], lost: [] },
  questStep: "q_harbor_names_that_fade:trace_buyer",
  questObjective: "Confront the buyer at Maren Manor",
  interactedNpcId: "cael_maren",
  presentNpcIds: ["cael_maren"],
}

export const PICKUP_FACTS: AuthoritativeTurnFacts = {
  ...HARBOR_FACTS,
  inventory: { gained: ["Salt glass bead"], lost: [] },
}

export const YSRA_VOICE: NarrationNpcVoice = {
  id: "ysra_venn",
  name: "Ysra Venn",
  voice: "teasing, steady, salt-rough warmth",
  personality: "captain, steady, salt-warm",
  want: "Ferry the erased twelve to safety",
}

export const CAEL_VOICE: NarrationNpcVoice = {
  id: "cael_maren",
  name: "Lord Cael Maren",
  voice: "calm, precise, velvet over iron",
  personality: "courteous, watchful",
  want: "Keep the manor ledger closed",
}
