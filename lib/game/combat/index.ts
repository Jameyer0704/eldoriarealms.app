export { armorClassFromGear, syncPlayerArmorClass } from "@/lib/game/combat/armor"
export { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
export type {
  AuthoritativeCombatCommand,
  AuthoritativeCombatInput,
  AuthoritativeCombatResult,
} from "@/lib/game/combat/authority"
export { resolveCombatAction, resolveUntilPlayerTurn, startRegisteredCombat } from "@/lib/game/combat/engine"
export { enemyIntentFor, withEnemyIntents } from "@/lib/game/combat/intent"
export { applyLootToInventory, victoryLoot } from "@/lib/game/combat/loot"
export {
  persistCombatEncounter,
  readRegisteredCombat,
  registerCombatEncounter,
  rejectClientCombatPatch,
} from "@/lib/game/combat/persist"
export { cryptoRng, parseDiceExpr, rollDiceExpr, sequenceRng } from "@/lib/game/combat/rng"
export {
  canCastSpell,
  resetSpellSlots,
  restoreSpellSlotsOnShortRest,
  spendSpellSlot,
} from "@/lib/game/combat/slots"
export { sceneStageCombatFromEncounter } from "@/lib/game/combat/stage"
export type {
  CombatActionKind,
  CombatActionRequest,
  CombatEncounter,
  CombatEnemyTemplate,
  CombatFeedback,
  CombatFighter,
  CombatGearItem,
  CombatLootItem,
  CombatPlayerSnapshot,
  CombatResolveInput,
  CombatRng,
  CombatRollBreakdown,
  CombatSpellOption,
  CombatStartInput,
  CombatStatus,
  CombatTurnResult,
  EnemyIntent,
  SlotMap,
} from "@/lib/game/combat/types"
