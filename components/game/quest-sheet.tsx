"use client"

import { useState } from "react"
import { lookupQuest } from "@/lib/content/quests"
import type { StoryMemory } from "@/lib/game/story-memory"
import { cn } from "@/lib/utils"

export function QuestSheet({ memory }: { memory: StoryMemory | null }) {
  const [animated, setAnimated] = useState<string | null>(null)

  if (!memory?.activeQuestId) {
    return (
      <p className="text-sm text-muted-foreground break-words">No active library quest pinned.</p>
    )
  }

  const quest = lookupQuest(memory.activeQuestId)
  if (!quest) {
    return (
      <p className="text-sm text-muted-foreground break-words">Quest not in catalog.</p>
    )
  }

  const done = new Set(memory.doneObjectiveIds ?? [])

  return (
    <div className="space-y-2">
      <h3 className="text-sm font-medium text-foreground break-words">{quest.name}</h3>
      <p className="text-sm text-muted-foreground break-words">{quest.sensory}</p>
      <ul className="space-y-1">
        {quest.objectives.map((objective) => {
          const isDone = done.has(objective.id)
          return (
            <li
              key={objective.id}
              className={cn(
                "min-h-11 flex items-center px-3 rounded-md border border-border text-sm break-words",
                isDone && animated !== objective.id && "text-muted-foreground",
                isDone && animated === objective.id && "quest-done",
              )}
              onAnimationEnd={() => setAnimated(null)}
            >
              {isDone ? "✓ " : "○ "}
              {objective.text}
            </li>
          )
        })}
      </ul>
    </div>
  )
}