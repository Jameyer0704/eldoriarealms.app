"use client"

import type { StoryMemory, AffectionDelta, BondMilestone } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Users, Heart } from "lucide-react"
import { AffectionPulse } from "@/components/motion/affection-pulse"
import { cn } from "@/lib/utils"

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

  const deltaById = new Map(deltas?.map((d) => [d.id, d]) ?? [])

  return (
    <Card className="bg-card/80 border-border">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="size-4 text-primary" />
          Companions & bonds
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-2">
        {companions.length === 0 && npcHearts.length === 0 && (
          <p className="text-xs text-muted-foreground">Allies who travel with you will show here.</p>
        )}
        {companions.map((c) => {
          const delta = deltaById.get(c.id)
          const pulseDelta =
            delta && delta.next > delta.previous ? delta.next - delta.previous : undefined
          const milestone = delta?.milestone !== "none" ? milestoneLabel(delta?.milestone ?? "none") : null
          return (
            <div
              key={c.id}
              className={cn(
                "text-xs rounded-md border border-border/60 px-2 py-1.5 min-h-11 flex flex-col justify-center",
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-medium">{c.name}</span>
                <div className="flex items-center gap-1.5">
                  {milestone && (
                    <Badge variant="secondary" className="text-[10px] h-5">
                      {milestone}
                    </Badge>
                  )}
                  {c.romanceable && <AffectionPulse delta={pulseDelta} />}
                </div>
              </div>
              <p className="text-[10px] text-muted-foreground">{c.role}</p>
              <div className="flex items-center gap-2 mt-1">
                <Heart className="size-3 text-chart-5" />
                <Progress value={Math.min(100, c.affection * 12)} className="h-1.5 flex-1" />
                <span className="text-[10px] tabular-nums">{c.affection}</span>
              </div>
              {typeof c.trust === "number" && (
                <div className="flex items-center gap-2 mt-1.5">
                  <span className="text-[10px] text-muted-foreground w-10 shrink-0">Trust</span>
                  <Progress value={Math.min(100, c.trust * 10)} className="h-1 flex-1" />
                </div>
              )}
              {typeof c.tension === "number" && c.tension > 0 && (
                <Badge variant="outline" className="mt-1 text-[10px] w-fit">
                  Tension {c.tension}
                </Badge>
              )}
            </div>
          )
        })}
        {npcHearts.map((n) => {
          const delta = deltaById.get(n.id)
          const pulseDelta =
            delta && delta.next > delta.previous ? delta.next - delta.previous : undefined
          return (
            <div
              key={n.id}
              className="text-xs flex items-center justify-between gap-2 px-1 min-h-11"
            >
              <span>{n.name}</span>
              <div className="flex items-center gap-2">
                <span className="text-[10px] text-muted-foreground tabular-nums">affection {n.affection}</span>
                <AffectionPulse delta={pulseDelta} />
              </div>
            </div>
          )
        })}
      </CardContent>
    </Card>
  )
}