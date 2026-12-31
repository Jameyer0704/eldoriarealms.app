import type { AuthoritativeTurnFacts } from "@/lib/game/turn/types"

export type NarrationPath = "romantic" | "adventure" | "tactical"
export type NarrationStake = "heart" | "wit" | "risk"

export interface NarrationChoice {
  path: NarrationPath
  stake: NarrationStake
  text: string
  skill: string
  dc: number
  tag: string
}

export interface NarrationNpcVoice {
  id: string
  name: string
  voice: string
  personality?: string
  want?: string
}

export interface NarrationCheckIssue {
  code:
    | "paragraphs"
    | "second-person"
    | "banned-phrase"
    | "as-you-tick"
    | "meta-talk"
    | "repeated-opener"
    | "choice-count"
    | "choice-tags"
    | "choice-paths"
    | "contradiction"
    | "missing-dialogue"
  detail: string
}

export interface NarrationCheckResult {
  ok: boolean
  issues: NarrationCheckIssue[]
}

export interface NarrationTurnInput {
  raw: string
  facts: AuthoritativeTurnFacts
  previousNarration?: string
  presentNpcs?: NarrationNpcVoice[]
  rollPending?: boolean
}

export interface NarrationTurnOutput {
  narration: string
  choices: string[]
  formattedChoices: NarrationChoice[]
  check: NarrationCheckResult
  repaired: boolean
  regenerated: boolean
}

export type NarrationGenerator = (prompt: string) => string | Promise<string>
