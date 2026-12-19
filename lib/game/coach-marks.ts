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
    body: "Tap Play Eldoria, confirm you are 13 or older, choose a hero, and the first scene ends on three things you can do. Guests get 4 turns. A free account gets 12 turns a day.",
  },
  play: {
    id: "play",
    title: "The gold buttons are your move",
    body: "Tap a choice under the scene, or type your own action and send it. Dice only appear when the story asks for a roll.",
  },
}