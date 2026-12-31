export type StoryPath = "romantic" | "adventure" | "tactical"

export type StoryMode = "play" | "read"

export type StoryRollOutcome = "success" | "fail" | "open"

export interface StoryRoll {
  natural: number
  modifier: number
  total: number
  dc?: number | null
  skill?: string | null
  outcome?: StoryRollOutcome
}

export interface StorySpeaker {
  name: string
  portraitSrc?: string | null
}

export interface StoryNarrationEntry {
  kind: "narration"
  id: string
  text: string
  speaker?: StorySpeaker | null
  roll?: StoryRoll | null
}

export interface StoryPlayerEntry {
  kind: "player"
  id: string
  text: string
}

export type StoryFeedEntry = StoryNarrationEntry | StoryPlayerEntry

export interface StoryChoice {
  path: StoryPath
  text: string
  /** Optional skill-check or bond tag shown on the cinematic choice row. */
  tag?: string
}

export interface TurnCount {
  used: number
  limit: number | null
}

export interface StoryLock {
  message: string
}
