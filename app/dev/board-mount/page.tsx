"use client"

import { BoardBossBand } from "@/components/game/board-boss-band"
import { BoardCreatorEntry } from "@/components/game/board-creator-entry"
import { BoardLivingScene } from "@/components/game/board-living-scene"
import { BOARD_MOCK_BOSS, BOARD_MOCK_BOSS_HP, BOARD_MOCK_GRIMOIRE } from "@/components/game/board-mocks"
import { BoardPlayLayout } from "@/components/game/board-play-layout"
import { BoardSceneBand } from "@/components/game/board-scene-band"
import { GrimoirePanel } from "@/components/grimoire/grimoire-panel"
import { JournalPanel } from "@/components/hud/journal-panel"
import { NarrationLayout } from "@/components/hud/narration-layout"
import { SatchelPanel } from "@/components/satchel"
import { StoryBeatView } from "@/components/story-text/story-beat-view"

const MOCK_BEAT = `The harbor smells of salt and rope. Lanterns sway above the tide-worn planks.

"You kept it," Ysra says.`

const MOCK_CHOICES = [
  "risk: Slip past the watch",
  "heart: Tell her you're glad she's safe",
  "Ask what she meant",
]

export default function BoardMountPreviewPage() {
  return (
    <div className="mx-auto min-h-[100dvh] max-w-[100vw] overflow-x-hidden bg-background px-3 py-4">
      <h1 className="mb-4 font-display text-xl text-primary" data-testid="board-mount-preview">
        Board mount preview (mocks)
      </h1>
      <BoardPlayLayout
        creatorEntry={<BoardCreatorEntry onOpenCreator={() => undefined} />}
        sceneBand={
          <BoardSceneBand
            locationLabel="Harbor Docks"
            timeOfDay="dusk"
            companionName="Ysra Venn"
          />
        }
      >
        <div className="space-y-6 py-4">
          <NarrationLayout
            narration={MOCK_BEAT}
            choices={MOCK_CHOICES}
            onChoiceSelect={() => undefined}
          />
          <StoryBeatView narration={MOCK_BEAT} choices={MOCK_CHOICES} />
          <BoardLivingScene
            place="quay"
            location="Harbor Docks"
            timeOfDay="dusk"
            hero="Traveler"
            beat="quiet"
            battle={{
              enemy: "Harbor Bailiff Vane",
              boss: true,
              hp: BOARD_MOCK_BOSS_HP,
              maxHp: 48,
              event: "attack",
            }}
          />
          <BoardBossBand boss={BOARD_MOCK_BOSS} hpCurrent={BOARD_MOCK_BOSS_HP} />
          <GrimoirePanel
            knownSpellIds={BOARD_MOCK_GRIMOIRE.knownSpellIds}
            spellSlots={BOARD_MOCK_GRIMOIRE.spellSlots}
            threadPoints={BOARD_MOCK_GRIMOIRE.threadPoints}
            presentNpcIds={BOARD_MOCK_GRIMOIRE.presentNpcIds}
            bondStages={BOARD_MOCK_GRIMOIRE.bondStages}
          />
          <SatchelPanel
            items={[]}
            locationId="loc_harbor_docks"
            memory={null}
            bondStages={{}}
            disabled={false}
            onUse={async () => undefined}
            onGive={async () => undefined}
          />
          <JournalPanel
            sessionId="mock-session"
            memory={null}
            recap={{
              where: "Harbor Docks",
              unfinished: "The token Ysra mentioned still waits.",
              company: "Ysra Venn",
            }}
          />
        </div>
      </BoardPlayLayout>
    </div>
  )
}