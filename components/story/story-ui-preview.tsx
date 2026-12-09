"use client"

import type { GameEvent } from "@/lib/types"
import { NarrationPanel } from "@/components/hud/narration-panel"
import { encodeNarrationMessage } from "@/lib/game/dm-choices"
import { Input } from "@/components/ui/input"
import { Button } from "@/components/ui/button"
import { Send, Sparkles } from "lucide-react"
import { useIosVisualViewport } from "@/lib/client/use-ios-visual-viewport"

const MOCK_NARRATION = encodeNarrationMessage(
  "Lantern light paints the tavern in honey and shadow. **Mira** sets a wine cup before you, her smile careful, curious.\n\n\"So you're the one the letters spoke of,\" she says. \"The realm keeps its secrets — but stories have a way of finding the right listener.\"",
  ["Ask Mira what she knows", "Order a drink and listen", "Slip out into the rainy street"],
)

const MOCK_EVENTS: GameEvent[] = [
  {
    id: "preview-1",
    session_id: "preview",
    player_id: "preview",
    event_type: "narration",
    message: MOCK_NARRATION,
    created_at: new Date().toISOString(),
    dice_data: null,
  },
]

/** Static layout preview for mobile QA (dev route only). */
export function StoryUiPreview() {
  useIosVisualViewport()
  return (
    <div className="flex h-[var(--app-height,100dvh)] min-h-dvh flex-col bg-background touch-manipulation overflow-hidden">
      <header className="safe-area-inset-x safe-area-top px-4 py-3 border-b border-border/60 shrink-0">
        <p className="font-display text-sm text-primary tracking-wider">Solo Adventure</p>
      </header>
      <div className="flex-1 min-h-0 px-3 pt-2">
        <div className="h-full rounded-xl overflow-hidden border border-border/30">
          <NarrationPanel
            events={MOCK_EVENTS}
            sceneLocation="Rivervale · The Gilded Tankard"
            onChoiceSelect={() => {}}
          />
        </div>
      </div>
      <div className="game-composer story-composer-bar px-3 pt-2 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom,0px))] safe-area-inset-x">
        <p className="text-[10px] font-display tracking-[0.18em] uppercase text-muted-foreground text-center mb-2">
          Your move
        </p>
        <div className="flex gap-2.5">
          <Input
            readOnly
            value=""
            placeholder="Type what you do…"
            className="flex-1 min-h-12 h-12 text-base rounded-xl border-primary/30"
          />
          <Button size="icon" className="touch-target min-h-12 min-w-12 size-12 rounded-xl btn-ember border-0" aria-label="Send">
            <Send className="size-5" />
          </Button>
        </div>
      </div>
      <p className="text-center text-[10px] text-muted-foreground pb-2 flex items-center justify-center gap-1">
        <Sparkles className="size-3" /> Dev mobile preview
      </p>
    </div>
  )
}