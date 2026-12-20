"use client"

import { useState } from "react"
import { StoryBeatView } from "./story-beat-view"

const HARBOR_BEAT = `The harbor smells of salt and rope. Lanterns sway above the tide-worn planks while the last ferry unloads in a spill of quiet laughter.

You spot Ysra at the end of the quay, hood drawn, watching your approach like she already knows what you will say.

"You kept it," Ysra says.

Detail: The docks thicken after dark — avoid the unlit row between crates seven and twelve if you want to stay unnoticed. Harbor watch rotates on the hour; the southern bell marks the handoff.`

const HARBOR_CHOICES = [
  "risk: Slip past the watch and follow her into the alley",
  "heart: Tell her you're glad she's safe",
  "Ask what she meant about the token",
]

export function TextAreaPreview() {
  const [streaming, setStreaming] = useState(false)

  return (
    <div className="min-h-[100dvh] bg-background px-4 py-8 sm:px-8">
      <header className="mx-auto mb-6 flex max-w-[68ch] flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="font-display text-xl text-primary">Text area preview</p>
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={streaming}
            onChange={(e) => setStreaming(e.target.checked)}
            className="size-5 accent-[var(--el-rose)]"
          />
          Streaming
        </label>
      </header>
      <div className="mx-auto max-w-[68ch]">
        <StoryBeatView
          narration={HARBOR_BEAT}
          streaming={streaming}
          choices={streaming ? undefined : HARBOR_CHOICES}
        />
      </div>
    </div>
  )
}