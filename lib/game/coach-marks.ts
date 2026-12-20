import { guestCoachLimitCopy } from "@/lib/game/guest-limit-copy"

export type CoachMarkId = "lobby" | "play"

export interface CoachMarkCopy {
  id: CoachMarkId
  title: string
  body: string
}

export const COACH_REPLAY_EVENT = "eldoria:replay-coach"

export function coachStorageKey(id: CoachMarkId): string {
  return `eldoria_coach_v1_${id}`
}

export const COACH_MARKS: Record<CoachMarkId, CoachMarkCopy> = {
  lobby: {
    id: "lobby",
    title: "Start on a choice",
    body: `Tap Play Eldoria, confirm you are 13 or older, choose a hero, and the first scene ends on things you can do. ${guestCoachLimitCopy()}`,
  },
  play: {
    id: "play",
    title: "Type a move or tap a suggestion",
    body: "Type what you do, or tap a suggested choice. Open Story to read the scene. Dice only appear when the story asks for a roll.",
  },
}