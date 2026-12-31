"use client"

import { CombatPanel } from "@/components/combat"
import type { CombatPanelPlayer } from "@/components/combat"
import { ChoiceCards } from "@/components/story/choice-cards"
import { StoryFeed } from "@/components/story/story-feed"
import { TurnCounter } from "@/components/story/turn-counter"
import type { StoryChoice, StoryFeedEntry } from "@/components/story/types"
import { CombatSlotFallback } from "./combat-slot-fallback"
import type {
  CombatActionRequest,
  CombatEncounter,
  CombatGearItem,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import type { Enemy } from "@/lib/types"
import styles from "./play.module.css"

export function PlayStoryColumn({
  entries,
  choices,
  streamingText,
  turnCount,
  guestMeter,
  error,
  busy,
  inCombat,
  enemies,
  combatEncounter,
  combatPlayer,
  combatInventory,
  combatSpells,
  onChoice,
  onCombatAction,
  onRegisteredCombatAction,
  onCombatContinue,
  onDismissError,
}: {
  entries: StoryFeedEntry[]
  choices: StoryChoice[]
  streamingText: string | null
  turnCount: number
  guestMeter: string | null
  error: string | null
  busy: boolean
  inCombat: boolean
  enemies: Enemy[]
  combatEncounter: CombatEncounter | null
  combatPlayer: CombatPanelPlayer
  combatInventory: CombatGearItem[]
  combatSpells: CombatSpellOption[]
  onChoice: (choice: StoryChoice) => void
  onCombatAction: (action: string) => void
  onRegisteredCombatAction: (action: CombatActionRequest) => void
  onCombatContinue: () => void
  onDismissError: () => void
}) {
  const showChoices = !streamingText && choices.length > 0 && !inCombat
  return (
    <div className={styles.story} data-testid="play-story-column">
      <div className={styles.storyMeta}>
        <TurnCounter turns={{ used: turnCount, limit: null }} />
        {guestMeter ? (
          <p className={styles.guestMeter} data-testid="guest-meter" data-guest-turn-meter="guest-turn-meter">
            {guestMeter}
          </p>
        ) : null}
      </div>
      {error ? (
        <p className={styles.alert} role="alert">
          {error}{" "}
          <button type="button" onClick={onDismissError}>
            Dismiss
          </button>
        </p>
      ) : null}
      {combatEncounter ? (
        <CombatPanel
          encounter={combatEncounter}
          player={combatPlayer}
          inventory={combatInventory}
          spells={combatSpells}
          busy={busy}
          onAction={onRegisteredCombatAction}
          onContinue={onCombatContinue}
        />
      ) : (
        <CombatSlotFallback
          enemies={enemies}
          inCombat={inCombat}
          disabled={busy}
          onAction={onCombatAction}
        />
      )}
      {inCombat || combatEncounter ? null : (
        <div className={styles.feed}>
          <StoryFeed entries={entries} streamingText={streamingText} stickToLatest={turnCount > 0 || Boolean(streamingText)} />
        </div>
      )}
      {showChoices ? <ChoiceCards choices={choices} disabled={busy} onSelect={onChoice} /> : null}
    </div>
  )
}
