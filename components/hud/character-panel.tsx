"use client"

import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Heart, Shield } from "lucide-react"
import { cn } from "@/lib/utils"

interface CharacterPanelProps {
  player: Player
  compact?: boolean
  effectiveArmorClass?: number
}

export function CharacterPanel({ player, compact = false, effectiveArmorClass: effectiveAC }: CharacterPanelProps) {
  const hpPercentage = (player.hit_points / player.max_hit_points) * 100

  const hpColor = hpPercentage < 25
    ? "text-destructive"
    : hpPercentage < 50
    ? "text-primary"
    : "text-accent"

  const hpBarColor = hpPercentage < 25
    ? "[&>div]:bg-destructive"
    : hpPercentage < 50
    ? "[&>div]:bg-primary"
    : "[&>div]:bg-accent"

  if (compact) {
    return (
      <div className="flex items-center gap-2 text-xs bg-card/50 p-2 rounded-lg">
        <div className="flex items-center gap-1">
          <Shield className="size-3 text-primary" />
          <span className="font-semibold">{player.character_name}</span>
        </div>
        <Badge variant="outline" className="text-[10px]">Lv {player.level}</Badge>
        <div className="flex items-center gap-1 ml-auto">
          <Heart className="size-3 text-destructive" />
          <span>{player.hit_points}/{player.max_hit_points}</span>
        </div>
      </div>
    )
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{player.character_name}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {player.character_class} · {player.character_race}
            </p>
          </div>
          <Badge className="bg-primary/20 text-primary">Level {player.level}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Health */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Heart className={cn("size-4", hpColor)} />
              <span className="font-medium">HP</span>
            </div>
            <span className="text-xs font-mono">{player.hit_points}/{player.max_hit_points}</span>
          </div>
          <Progress
            value={hpPercentage}
            className={cn("h-2", hpBarColor)}
          />
        </div>

        {/* Armor Class */}
        <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50">
          <div className="flex items-center gap-2">
            <Shield className="size-4 text-primary" />
            <span className="text-sm font-medium">AC</span>
          </div>
          <div className="flex items-center gap-1.5">
            {effectiveAC !== undefined && effectiveAC !== player.armor_class ? (
              <>
                <span className="text-xs text-muted-foreground line-through">{player.armor_class}</span>
                <span className="text-sm font-semibold text-chart-5">{effectiveAC}</span>
              </>
            ) : (
              <span className="text-sm font-semibold">{player.armor_class}</span>
            )}
          </div>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded bg-muted/30">
            <p className="text-muted-foreground">XP</p>
            <p className="font-semibold">{player.experience_points}</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-muted-foreground">Gold</p>
            <p className="font-semibold">{player.gold}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
