import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import { FREE_DAILY_AI_TURNS } from "@/lib/billing/plans"

export function guestTurnCountLabel(): string {
  return `${GUEST_TURN_CAP} turns`
}

export function guestHowToPlayLimitCopy(): string {
  return `Guests get ${GUEST_TURN_CAP} turns in total. A free account keeps the tale and adds more turns each day.`
}

export function guestAgeGateLimitCopy(): string {
  return `Guests can play ${GUEST_TURN_CAP} turns in total. A free account keeps the tale and gets ${FREE_DAILY_AI_TURNS} turns a day.`
}

export function guestCoachLimitCopy(): string {
  return `Guests get ${GUEST_TURN_CAP} turns in total. A free account gets ${FREE_DAILY_AI_TURNS} turns a day.`
}

export function guestSavePromptLimitCopy(): string {
  return `Guests get ${GUEST_TURN_CAP} turns in total. Save your tale and keep playing: free accounts get ${FREE_DAILY_AI_TURNS} turns a day.`
}

export function guestFaqLimitCopy(): string {
  return `Guests get ${GUEST_TURN_CAP} turns in total.`
}
