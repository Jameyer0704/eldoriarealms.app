"use client"

import type { StoryMemory } from "@/lib/game/story-memory"
import { buildAdventureJournal } from "@/lib/game/adventure-journal"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"

export function JournalPanel({ memory }: { memory: StoryMemory | null }) {
  const journal = buildAdventureJournal(memory)

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden rounded-lg border border-border bg-card/80">
      <div className="px-3 py-2 border-b border-border">
        <p className="text-sm font-medium">Journal</p>
      </div>
      <Tabs defaultValue="quests" className="min-w-0 max-w-full overflow-x-hidden">
        <TabsList className="grid w-full grid-cols-3 h-auto min-h-11 p-1 gap-1 rounded-none border-0 bg-muted/30">
          <TabsTrigger value="quests" className="min-h-11 min-w-0 px-2 text-sm">
            Quests
          </TabsTrigger>
          <TabsTrigger value="people" className="min-h-11 min-w-0 px-2 text-sm">
            People
          </TabsTrigger>
          <TabsTrigger value="world" className="min-h-11 min-w-0 px-2 text-sm">
            World
          </TabsTrigger>
        </TabsList>
        <TabsContent value="quests" className="m-0 px-3 pb-3 pt-2 space-y-2 max-h-72 overflow-y-auto overscroll-contain">
          {journal.quests.length === 0 ? (
            <p className="text-xs text-muted-foreground">Quests appear as the story unfolds.</p>
          ) : (
            journal.quests.map((q) => (
              <div key={q.id} className="rounded-lg border border-primary/25 px-2.5 py-2">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <p className="text-sm font-medium break-words flex-1 min-w-0">{q.title}</p>
                  <Badge variant="outline" className="text-[9px] h-4 shrink-0">
                    {q.status === "active" ? "Active" : "Complete"}
                  </Badge>
                  <Badge variant="outline" className="text-[9px] h-4 shrink-0">
                    {q.kind === "main" ? "Main" : "Side"}
                  </Badge>
                </div>
                <p className="text-xs text-muted-foreground break-words flex gap-1.5">
                  <span>{q.objectiveDone ? "✓" : "○"}</span>
                  <span className={q.objectiveDone ? "line-through" : ""}>{q.objective}</span>
                </p>
              </div>
            ))
          )}
        </TabsContent>
        <TabsContent value="people" className="m-0 px-3 pb-3 pt-2 space-y-2 max-h-72 overflow-y-auto overscroll-contain">
          {journal.people.length === 0 ? (
            <p className="text-xs text-muted-foreground">People you meet will be remembered here.</p>
          ) : (
            journal.people.map((p) => (
              <div key={p.id} className="rounded-lg border border-border/60 px-2.5 py-2">
                <p className="text-sm font-medium break-words">{p.name}</p>
                <p className="text-xs text-muted-foreground break-words">{p.role}</p>
                <p className="text-xs text-foreground/80 break-words mt-0.5">
                  {p.detail}
                  {p.factionName ? ` · ${p.factionName}` : ""}
                </p>
              </div>
            ))
          )}
        </TabsContent>
        <TabsContent value="world" className="m-0 px-3 pb-3 pt-2 space-y-3 max-h-72 overflow-y-auto overscroll-contain">
          {journal.places.length === 0 && journal.decisions.length === 0 ? (
            <p className="text-xs text-muted-foreground">Places and choices show up as you travel.</p>
          ) : (
            <>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">Places</p>
                {journal.places.length === 0 ? (
                  <p className="text-xs text-muted-foreground">—</p>
                ) : (
                  <div className="flex flex-wrap gap-1.5">
                    {journal.places.map((pl) => (
                      <span
                        key={pl.name}
                        className="inline-flex max-w-full break-words rounded-md border border-border/60 bg-muted/30 px-2 py-1 text-xs"
                      >
                        {pl.name}
                      </span>
                    ))}
                  </div>
                )}
              </div>
              <div>
                <p className="text-[10px] uppercase tracking-wide text-muted-foreground mb-1.5">So far</p>
                {journal.decisions.length === 0 ? (
                  <p className="text-xs text-muted-foreground">Choices you make will be remembered here.</p>
                ) : (
                  <ul className="space-y-1">
                    {journal.decisions.map((d, i) => (
                      <li key={`${i}-${d.text.slice(0, 24)}`} className="text-xs text-muted-foreground break-words">
                        {d.text}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}