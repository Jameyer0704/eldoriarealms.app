/** Guest story turns included before a free account is required. Safe to import from client UI. */
export const GUEST_TURN_CAP = 4

/** Display label for the guest turn allowance. Copy only; enforcement stays on GUEST_TURN_CAP. */
export function guestTurnCountLabel(): string {
  return `${GUEST_TURN_CAP} turns`
}
