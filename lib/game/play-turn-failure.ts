import { turnErrorCopy } from "@/lib/game/turn-error-copy"

export type PlayTurnFailureKind =
  | "guest-cap"
  | "unconfirmed"
  | "narrator-stopped"
  | "roll-retry"
  | "other"

export type PlayTurnFailure = {
  kind: PlayTurnFailureKind
  uncertain: boolean
  message: string
}

export function classifyPlayTurnFailure(input: {
  code?: string
  guest?: boolean
  roll?: boolean
}): PlayTurnFailure {
  const code = input.code?.trim() ?? ""
  if (input.roll && (code === "DM_UNAVAILABLE" || code === "TURN_UNCONFIRMED" || !code)) {
    return {
      kind: "roll-retry",
      uncertain: false,
      message: "The check is saved. Continue the story to finish this roll.",
    }
  }
  if (code === "GUEST_TURN_LIMIT") {
    return {
      kind: "guest-cap",
      uncertain: false,
      message: turnErrorCopy({ code: "GUEST_TURN_LIMIT" }).message,
    }
  }
  if (code === "TURN_UNCONFIRMED") {
    return {
      kind: "unconfirmed",
      uncertain: true,
      message: "Turn unconfirmed. Check the story for a reply before sending again.",
    }
  }
  if (code === "DM_UNAVAILABLE" || !code) {
    return {
      kind: "narrator-stopped",
      uncertain: false,
      message: "The narrator stopped. Your action is ready to retry.",
    }
  }
  return {
    kind: "other",
    uncertain: false,
    message: turnErrorCopy({ code }).message,
  }
}
