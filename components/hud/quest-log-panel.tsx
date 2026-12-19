"use client"

import type { StoryMemory } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Scroll } from "lucide-react"
import { buildQuestJournalView } from "@/lib/game/adventure-journal"
import { QuestCard } from "@/components/journal/quest-card"

export function QuestLogPanel({ memory }: { memory: StoryMemory | null }) {
  const view = buildQuestJournalView(memory)
  const active = [...view.main, ...view.romance, ...view.faction]
  const complete = view.completed

  return (
    <Card className="bg-card/80 border-border min-w-0 max-w-full overflow-x-hidden">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Scroll className="size-4 text-primary" />
          Journal
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 min-w-0">
        {active.length === 0 && complete.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            No quests yet. Follow a lead and one will find you.
          </p>
        ) : (
          <div className="max-h-72 overflow-y-auto overscroll-contain pr-1 min-w-0">
            <div className="space-y-2">
              {active.map((c) => (
                <QuestCard key={c.questId} card={c} />
              ))}
              {complete.map((c) => (
                <QuestCard key={c.questId} card={c} />
              ))}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  )
}