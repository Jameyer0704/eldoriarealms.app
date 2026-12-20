import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"

export type TurnErrorKind = "voided" | "unconfirmed" | "quota" | "guest-cap" | "other"

export interface TurnErrorCopy {
  kind: TurnErrorKind
  message: string
  turnSpent: boolean
  retryFree: boolean
}

const VOIDED_CODES = new Set(["DM_UNAVAILABLE", "RATE_LIMITED", "AI_NOT_CONFIGURED"])
const UNCONFIRMED_CODES = new Set(["TURN_UNCONFIRMED"])
const QUOTA_CODES = new Set(["AI_QUOTA_EXCEEDED"])
const GUEST_CAP_CODES = new Set(["GUEST_TURN_LIMIT"])

export function turnErrorCopy(input: {
  kind?: TurnErrorKind
  code?: string
}): TurnErrorCopy {
  const kind = input.kind ?? kindFromCode(input.code)
  switch (kind) {
    case "voided":
      return {
        kind,
        message: "This turn was not counted. Retry is free.",
        turnSpent: false,
        retryFree: true,
      }
    case "unconfirmed":
      return {
        kind,
        message:
          "This turn was not counted. Check the story for a reply before sending again. If no reply appears, Retry is free.",
        turnSpent: false,
        retryFree: true,
      }
    case "quota":
      return {
        kind,
        message:
          "You have used the turns available on this account. This action was not sent, and no turn was counted. Retrying will not help until more turns are available.",
        turnSpent: false,
        retryFree: false,
      }
    case "guest-cap":
      return {
        kind,
        message: `Guests get ${GUEST_TURN_CAP} turns in total. This action was not sent. Save the tale with a free account to keep playing.`,
        turnSpent: false,
        retryFree: false,
      }
    default:
      return {
        kind: "other",
        message: "Something went wrong. This turn was not counted. Tap Send to try again.",
        turnSpent: false,
        retryFree: true,
      }
  }
}

function kindFromCode(code: string | undefined): TurnErrorKind {
  if (!code) return "other"
  if (VOIDED_CODES.has(code)) return "voided"
  if (UNCONFIRMED_CODES.has(code)) return "unconfirmed"
  if (QUOTA_CODES.has(code)) return "quota"
  if (GUEST_CAP_CODES.has(code)) return "guest-cap"
  return "other"
}
