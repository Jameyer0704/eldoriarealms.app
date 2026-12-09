"use client"

import type { StoryMemory } from "@/lib/game/story-memory"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Users, Heart } from "lucide-react"
import { AffectionPulse } from "@/components/motion/affection-pulse"

export function CompanionsPanel({ memory }: { memory: StoryMemory | null }) {
  const companions = memory?.companions?.filter((c) => c.recruited) ?? []
  const npcHearts =
    memory?.npcs?.filter((n) => n.romanceable && n.affection >= 2).slice(0, 4) ?? []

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
        {companions.map((c) => (
          <div key={c.id} className="text-xs rounded-md border border-border/60 px-2 py-1.5">
            <div className="flex items-center justify-between gap-2">
              <span className="font-medium">{c.name}</span>
              {c.romanceable && <AffectionPulse active />}
            </div>
            <p className="text-[10px] text-muted-foreground">{c.role}</p>
            <div className="flex items-center gap-2 mt-1">
              <Heart className="size-3 text-chart-5" />
              <Progress value={Math.min(100, c.affection * 12)} className="h-1.5 flex-1" />
              <span className="text-[10px] tabular-nums">{c.affection}</span>
            </div>
          </div>
        ))}
        {npcHearts.map((n) => (
          <div key={n.id} className="text-xs flex items-center justify-between gap-2 px-1">
            <span>{n.name}</span>
            <span className="text-[10px] text-muted-foreground">affection {n.affection}</span>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}