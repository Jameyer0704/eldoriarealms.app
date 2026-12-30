import type { BossArtSlug } from "./art"

/** Multi-phase story boss definitions (Wren bosses.md). */

export type BossPhaseMode = 2 | 3

export type TelegraphShape = "line" | "circle" | "cone" | "full"

export type PlayerStance = "risk" | "wit" | "heart"

export interface BossTelegraph {
  id: string
  /** Shown to the player before damage resolves (batch-07: 600–1200ms). */
  label: string
  shape: TelegraphShape
  durationMs: number
  /** Flavor from Wren spec — what the boss is winding up. */
  windup: string
  recommendedStances?: PlayerStance[]
}

export interface BossWeakness {
  id: string
  description: string
  /** Stance or tag that exploits the mechanic. */
  counterStances: PlayerStance[]
  /** Narrator-facing counter (spell, skill, item). */
  counterHint: string
  /** Optional linked duet spell id from magic catalog. */
  duetSpellId?: string
}

export interface BossPhaseDef {
  phase: 1 | 2 | 3
  name: string
  telegraph: BossTelegraph
  attackSummary: string
  saveOrDc?: string
  weaknesses: BossWeakness[]
  matureViolenceNote?: string
}

export interface BossDef {
  id: string
  slug: string
  name: string
  epithet: string
  act: string
  location: string
  lore: string
  ac: number
  hpMax: number
  attackBonus: number
  damageExpr: string
  phaseMode: BossPhaseMode
  phases: BossPhaseDef[]
  romanceTie: string
  dropItemIds: string[]
  storyFlags: string[]
  /** Lyra cartoon asset slug (boss-{artSlug}-*.webp). */
  artSlug: BossArtSlug
}