import type { RomanceStage } from "@/lib/game/bonds/types"
import { BOSS_HARBOR_BAILIFF_VANE } from "@/lib/game/bosses"
import type { BossDef } from "@/lib/game/bosses"

/** Static fixture data for H2 panel mounts (no extra API calls). */
export const BOARD_MOCK_GRIMOIRE = {
  knownSpellIds: ["sp_salt_veil", "sp_current_pull", "sp_astral_sight"],
  spellSlots: 2,
  threadPoints: 1,
  overchargeAvailable: false,
  presentNpcIds: ["ysra_venn", "miri"],
  bondStages: {
    ysra_venn: "friend" satisfies RomanceStage,
    miri: "acquaintance" satisfies RomanceStage,
  } as Record<string, RomanceStage>,
}

export const BOARD_MOCK_BOSS: BossDef = BOSS_HARBOR_BAILIFF_VANE

export const BOARD_MOCK_BOSS_HP = 36