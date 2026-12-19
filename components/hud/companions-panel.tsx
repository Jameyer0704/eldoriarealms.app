"use client"

import type { StoryMemory, AffectionDelta } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { tideView } from "@/lib/game/tideglass"
import { Users } from "lucide-react"
import { BondsPanel } from "@/components/bonds"

export function CompanionsPanel({
  memory,
  deltas,
}: {
  memory: StoryMemory | null
  deltas?: AffectionDelta[]
}) {
  const journal = memory?.journal ?? []
  const tide = memory?.tideglass && tideView(memory.tideglass)
  const witness = tide?.complete ? tide : undefined

  return (
    <Card className="bg-card/80 border-border min-w-0 max-w-full overflow-x-hidden">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="size-4 text-primary" />
          People
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3">
        <Tabs defaultValue="bonds">
          <TabsList className="grid w-full grid-cols-2 h-auto">
            <TabsTrigger value="bonds" className="min-h-11 text-xs">
              Bonds
            </TabsTrigger>
            <TabsTrigger value="journal" className="min-h-11 text-xs">
              Journal
            </TabsTrigger>
          </TabsList>
          <TabsContent value="bonds" className="space-y-2 mt-2 min-w-0">
            {witness && (
              <section className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3 min-w-0">
                <p className="text-xs text-muted-foreground">Last meeting · Harbor Docks</p>
                <h3 className="font-display text-lg text-primary break-words">
                  {witness.ally.name} · {witness.tie}
                </h3>
                <p className="text-sm leading-relaxed break-words">{witness.journal[witness.second ? 6 : 2]}</p>
              </section>
            )}
            <BondsPanel memory={memory} deltas={deltas} />
          </TabsContent>
          <TabsContent value="journal" className="space-y-2 mt-2">
            {witness && (
              <div className="rounded-xl border border-primary/30 p-3 min-w-0">
                <p className="mb-2 text-sm font-medium text-primary break-words">
                  {witness.chapter} · {witness.ally.name}
                </p>
                <p className="text-sm leading-relaxed break-words">{witness.journal.at(-1)}</p>
              </div>
            )}
            {!witness && journal.length === 0 && (
              <p className="text-xs text-muted-foreground break-words">
                Memories you unlock with your companions appear here.
              </p>
            )}
            {journal.map((entry) => (
              <div key={entry.id} className="min-h-11 min-w-0 rounded-md border border-border/50 px-2 py-2">
                <div className="flex flex-wrap items-center gap-2 mb-1">
                  <span className="text-xs font-medium bg-secondary px-2 py-0.5 rounded">{entry.title}</span>
                  <span className="text-xs font-medium">{entry.subjectName}</span>
                </div>
                <p className="text-sm text-muted-foreground break-words">{entry.memory}</p>
              </div>
            ))}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}