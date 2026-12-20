"use client"

import { DialogueGlassFrame } from "@/components/dialogue/dialogue-glass-frame"
import { StoryBeatView } from "@/components/story-text/story-beat-view"
import { StreamingInkText } from "@/components/motion/streaming-ink-text"
import { StoryChoiceCards } from "@/components/story/story-choice-cards"
import type { ReaderFontSize, ReaderLineComfort } from "@/lib/game/reader-preferences"

export interface NarrationLayoutProps {
  narration: string
  streaming?: boolean
  choices?: string[]
  choicesDisabled?: boolean
  onChoiceSelect?: (choice: string) => void
  readerFontSize?: ReaderFontSize
  readerLineComfort?: ReaderLineComfort
  /** When true, keep E2 choice cards below the beat instead of StoryChoiceDeck. */
  useLegacyChoiceCards?: boolean
  isLatest?: boolean
}

export function NarrationLayout({
  narration,
  streaming = false,
  choices = [],
  choicesDisabled = false,
  onChoiceSelect,
  readerFontSize = "base",
  readerLineComfort = "normal",
  useLegacyChoiceCards = true,
  isLatest = true,
}: NarrationLayoutProps) {
  return (
    <DialogueGlassFrame>
      <div
        className="min-w-0 overflow-x-hidden"
        data-testid="narration-layout"
        data-reader-size={readerFontSize}
        data-reader-leading={readerLineComfort}
      >
        {streaming ? (
          <div className="whitespace-pre-wrap" aria-busy="true">
            <StreamingInkText text={narration} />
          </div>
        ) : (
          <StoryBeatView
            narration={narration}
            streaming={false}
            isLatest={isLatest}
            choices={
              !useLegacyChoiceCards && choices.length > 0 && onChoiceSelect
                ? choices
                : undefined
            }
            choicesDisabled={choicesDisabled}
            onChoice={
              !useLegacyChoiceCards && onChoiceSelect ? onChoiceSelect : undefined
            }
          />
        )}
        {!streaming &&
          useLegacyChoiceCards &&
          choices.length > 0 &&
          onChoiceSelect && (
            <StoryChoiceCards choices={choices} onSelect={onChoiceSelect} />
          )}
      </div>
    </DialogueGlassFrame>
  )
}
