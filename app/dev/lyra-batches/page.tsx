"use client"

import { useState } from "react"
import { BondsPanel } from "@/components/bonds/bonds-panel"
import { NarrationLayout } from "@/components/hud/narration-layout"
import { EldoriaAppShell, GlassBottomSheet, PlayBottomDock } from "@/components/shell"
import { EmptyState } from "@/components/empty-states"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"

const MOCK_NARRATION = `*Lantern light trembles on the harbor stones.*

Ysra Venn: "You kept your word tonight. That matters more than you know."

The tide pulls at the ropes while the quay settles into quiet.`

export default function LyraBatchesDevPage() {
  const [tab, setTab] = useState<"map" | "satchel" | "journal" | "bonds" | "more">("bonds")
  const [bondsOpen, setBondsOpen] = useState(true)
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })

  return (
    <EldoriaAppShell
      title="Harbor mock"
      dock={
        <PlayBottomDock
          active={tab}
          onTab={(next) => {
            setTab(next)
            if (next === "bonds") setBondsOpen(true)
          }}
        />
      }
    >
      <div className="mx-auto flex max-w-[720px] flex-col gap-4 px-4 py-4">
        <NarrationLayout
          narration={MOCK_NARRATION}
          choices={["Ask what she means", "Confide in her", "Stay silent"]}
          onChoiceSelect={() => undefined}
        />
        <EmptyState
          glyph="🎒"
          heading="Your satchel is light"
          body="Nothing rests here yet. The harbor keeps small wonders for those who wander."
          ctaLabel="Wander out"
          onCta={() => undefined}
        />
      </div>
      <GlassBottomSheet
        open={bondsOpen && tab === "bonds"}
        titleId="lyra-bonds-title"
        onClose={() => setBondsOpen(false)}
        desktopRail={<BondsPanel memory={memory} />}
      >
        <BondsPanel memory={memory} />
      </GlassBottomSheet>
    </EldoriaAppShell>
  )
}