"use client"

import type { StoryMemory, AffectionDelta, BondMilestone } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { tideView } from "@/lib/game/tideglass"
import { Users, Heart } from "lucide-react"
import { AffectionPulse } from "@/components/motion/affection-pulse"
import { WorldCompanion } from "@/components/game/world-props"
function milestoneLabel(m: BondMilestone): string | null {
  switch (m) {
    case "warm":
      return "Warm"
    case "trust":
      return "Trust"
    case "intimacy":
      return "Intimacy"
    default:
      return null
  }
}

function subjectStats(memory: StoryMemory, subjectId: string) {
  const c = memory.companions.find((x) => x.id === subjectId)
  if (c) return { affection: c.affection, trust: c.trust ?? 0 }
  const n = memory.npcs.find((x) => x.id === subjectId)
  if (n) return { affection: n.affection, trust: n.trust ?? 0 }
  return null
}

export function CompanionsPanel({
  memory,
  deltas,
}: {
  memory: StoryMemory | null
  deltas?: AffectionDelta[]
}) {
  const companions = memory?.companions?.filter((c) => c.recruited) ?? []
  const npcHearts =
    memory?.npcs?.filter((n) => n.romanceable && n.affection >= 2).slice(0, 4) ?? []
  const journal = memory?.journal ?? []
  const tide = memory?.tideglass && tideView(memory.tideglass)
  const witness = tide?.complete ? tide : undefined

  const deltaById = new Map(deltas?.map((d) => [d.id, d]) ?? [])

  const renderBondRow = (
    id: string,
    name: string,
    role: string,
    affection: number,
    romanceable: boolean,
    trust?: number,
    tension?: number,
    voice?: string,
    traits?: string[],
  ) => {
    const delta = deltaById.get(id)
    const pulseDelta =
      delta && delta.next > delta.previous ? delta.next - delta.previous : undefined
    const milestone = delta?.milestone !== "none" ? milestoneLabel(delta?.milestone ?? "none") : null
    const trustVal = trust ?? 0
    return (
      <div
        key={id}
        className="text-sm rounded-xl border border-border/60 px-3 py-3 min-h-11 min-w-0 flex flex-col justify-center"
      >
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 items-center gap-2">
            <WorldCompanion name={name} size={42} />
            <span className="font-medium break-words min-w-0">{name}</span>
          </div>
          <div className="flex items-center gap-1.5">
            {milestone && (
              <Badge variant="secondary" className="text-xs h-5">
                {milestone}
              </Badge>
            )}
            {romanceable && <AffectionPulse delta={pulseDelta} />}
          </div>
        </div>
        <p className="text-xs text-muted-foreground">{role}</p>
        {voice?.trim() && (
          <p className="text-xs text-muted-foreground line-clamp-2 mt-0.5">{voice}</p>
        )}
        {traits && traits.length > 0 && (
          <div className="flex flex-wrap gap-1 mt-1">
            {traits.map((t) => (
              <Badge key={t} variant="outline" className="text-xs pointer-events-none">
                {t}
              </Badge>
            ))}
          </div>
        )}
        <div className="flex items-center gap-2 mt-1">
          <Heart className="size-3 text-chart-5" />
          <Progress aria-label={`Affection with ${name}`} aria-valuetext={`${affection} out of 10`} value={Math.max(0, Math.min(100, affection * 10))} className="h-1.5 flex-1" />
          <span className="text-xs tabular-nums">{affection}</span>
        </div>
        <div className="flex items-center gap-2 mt-1.5">
          <span className="text-xs text-muted-foreground w-10 shrink-0">Trust</span>
          <Progress aria-label={`Trust with ${name}`} aria-valuetext={`${trustVal} out of 10`} value={Math.max(0, Math.min(100, trustVal * 10))} className="h-1 flex-1" />
          <span className="text-xs tabular-nums">{trustVal}</span>
        </div>
        {typeof tension === "number" && tension > 0 && (
          <Badge variant="outline" className="mt-1 text-xs w-fit">
            Tension {tension}
          </Badge>
        )}
      </div>
    )
  }

  return (
    <Card className="bg-card/80 border-border min-w-0 max-w-full overflow-x-hidden">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="size-4 text-primary" />
          Companions & bonds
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
          <TabsContent value="bonds" className="space-y-2 mt-2">
            {witness && (
              <section className="space-y-2 rounded-xl border border-primary/30 bg-primary/5 p-3">
                <p className="text-xs text-muted-foreground">Last meeting · Harbor Docks</p>
                <h3 className="font-display text-lg text-primary">{witness.ally.name} · {witness.tie}</h3>
                <p className="text-sm leading-relaxed">{witness.journal[witness.second ? 6 : 2]}</p>
              </section>
            )}
            {!witness && companions.length === 0 && npcHearts.length === 0 && (
              <p className="text-xs text-muted-foreground">Allies who travel with you will show here.</p>
            )}
            {companions.map((c) =>
              renderBondRow(
                c.id,
                c.name,
                c.role,
                c.affection,
                c.romanceable,
                c.trust,
                c.tension,
                c.voice,
                c.traits,
              ),
            )}
            {npcHearts.map((n) =>
              renderBondRow(
                n.id,
                n.name,
                n.role,
                n.affection,
                n.romanceable,
                n.trust,
                n.tension,
                n.voice,
                n.traits,
              ),
            )}
          </TabsContent>
          <TabsContent value="journal" className="space-y-2 mt-2">
            {witness && (
              <div className="rounded-xl border border-primary/30 p-3">
                <p className="mb-2 text-sm font-medium text-primary">{witness.chapter} · {witness.ally.name}</p>
                <p className="text-sm leading-relaxed">{witness.journal.at(-1)}</p>
              </div>
            )}
            {!witness && journal.length === 0 && (
              <p className="text-xs text-muted-foreground">
                Memories you unlock with your companions appear here.
              </p>
            )}
            {journal.map((entry) => {
              const live = memory ? subjectStats(memory, entry.subjectId) : null
              return (
                <div key={entry.id} className="min-h-11 min-w-0 rounded-md border border-border/50 px-2 py-2">
                  <div className="flex flex-wrap items-center gap-2 mb-1">
                    <Badge variant="secondary" className="text-xs">
                      {entry.title}
                    </Badge>
                    <span className="text-xs font-medium">{entry.subjectName}</span>
                  </div>
                  <p className="text-sm text-muted-foreground break-words">{entry.memory}</p>
                  {live && (
                    <p className="text-xs text-muted-foreground mt-1">
                      Affection {live.affection} · Trust {live.trust}
                    </p>
                  )}
                </div>
              )
            })}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  )
}
