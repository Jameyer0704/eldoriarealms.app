import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

/** Guest HUD meter. Display only — enforcement stays on the server cap. */
export function guestTurnMeterLabel(input: {
  isGuest: boolean
  used: number
  limit: number | null
  party?: boolean
}): string | null {
  if (input.isGuest) {
    const used = Math.max(0, Math.min(input.used, GUEST_TURN_CAP))
    return `${used} / ${GUEST_TURN_CAP} guest turns`
  }
  if (input.limit === null) return "Unlimited turns"
  const prefix = input.party ? "Party " : ""
  return `${prefix}${Math.min(input.used, input.limit)} / ${input.limit} turns`
}
