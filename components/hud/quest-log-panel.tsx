"use client"

import type { StoryMemory } from "@/lib/game/story-memory"
import { JournalQuests } from "@/components/journal/journal-quests"
import journalStyles from "@/components/journal/journal.module.css"

export function QuestLogPanel({ memory }: { memory: StoryMemory | null }) {
  return (
    <section
      className={`${journalStyles.root} bg-card/80 border border-border rounded-xl min-w-0 max-w-full overflow-x-hidden`}
      aria-label="Journal"
    >
      <header className="px-3 py-2 border-b border-border/60">
        <h3 className="font-[family-name:var(--font-fraunces)] text-lg text-foreground m-0">
          Journal
        </h3>
      </header>
      <div className="px-3 py-3 max-h-80 overflow-y-auto overscroll-contain">
        <JournalQuests memory={memory} />
      </div>
    </section>
  )
}