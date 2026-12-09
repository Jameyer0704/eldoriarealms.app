"use client"

import type { StoryMemory, StoryMemoryQuest } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Scroll } from "lucide-react"
import { cn } from "@/lib/utils"

export function QuestLogPanel({ memory }: { memory: StoryMemory | null }) {
  const quests = memory?.quests ?? []
  const active = quests.filter((q) => q.status === "active")
  const complete = quests.filter((q) => q.status === "complete")

  return (
    <Card className="bg-card/80 border-border">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Scroll className="size-4 text-primary" />
          Quest log
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        {active.length === 0 && complete.length === 0 ? (
          <p className="text-xs text-muted-foreground">Quests appear as the story unfolds.</p>
        ) : (
          <ScrollArea className="max-h-48">
            <div className="space-y-3">
              {active.map((q) => (
                <QuestCard key={q.id} quest={q} />
              ))}
              {complete.map((q) => (
                <QuestCard key={q.id} quest={q} done />
              ))}
            </div>
          </ScrollArea>
        )}
      </CardContent>
    </Card>
  )
}

function QuestCard({ quest, done }: { quest: StoryMemoryQuest; done?: boolean }) {
  return (
    <div className={cn("rounded-lg border px-2.5 py-2", done ? "border-border/50 opacity-70" : "border-primary/25")}>
      <div className="flex items-center gap-2 mb-1">
        <p className="text-xs font-medium text-foreground flex-1">{quest.title}</p>
        <Badge variant="outline" className="text-[9px] h-4">
          {quest.kind === "main" ? "Main" : "Side"}
        </Badge>
      </div>
      <ul className="space-y-0.5 mb-1">
        {quest.objectives.map((o) => (
          <li key={o.id} className="text-[10px] text-muted-foreground flex gap-1.5">
            <span>{o.done ? "✓" : "○"}</span>
            <span className={o.done ? "line-through" : ""}>{o.text}</span>
          </li>
        ))}
      </ul>
      {quest.reward && <p className="text-[10px] text-primary/80">Reward: {quest.reward}</p>}
    </div>
  )
}