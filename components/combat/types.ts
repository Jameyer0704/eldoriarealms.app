import type {
  CombatActionRequest,
  CombatEncounter,
  CombatGearItem,
  CombatSpellOption,
} from "@/lib/game/combat/types"

/**
 * CombatPanel props for WS-5 GameBoard cutover.
 *
 * Mount in the combat slot. Feed SceneStage with
 * `sceneStageCombatFromEncounter(encounter)` — do not edit SceneStage.
 *
 * The parent owns authoritative state. CombatPanel only renders and emits
 * `onAction`. Resolve those actions on the server through
 * `applyAuthoritativeCombat` (lib/game/combat/authority.ts).
 */
export type CombatPanelPlayer = {
  name: string
  hp: number
  maxHp: number
  ac: number
  spellSlots: Record<string, number>
  spellSlotsMax: Record<string, number>
}

export type CombatPanelProps = {
  encounter: CombatEncounter
  player: CombatPanelPlayer
  inventory: CombatGearItem[]
  spells: CombatSpellOption[]
  busy?: boolean
  reducedMotion?: boolean
  className?: string
  onAction: (action: CombatActionRequest) => void
  onContinue?: () => void
}

export type { CombatActionRequest, CombatEncounter, CombatGearItem, CombatSpellOption }
