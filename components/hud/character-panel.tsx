"use client"

import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Heart, 
  Shield, 
  Sparkles, 
  TrendingUp,
  Sword,
  MapPin,
  ChevronDown,
  ChevronUp,
} from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"
import { getAbilityModifier, formatModifier } from "@/lib/game/dice"

interface CharacterPanelProps {
  player: Player
  compact?: boolean
}

export function CharacterPanel({ player, compact = false }: CharacterPanelProps) {
  const [expanded, setExpanded] = useState(!compact)

  const hpPercentage = (player.hit_points / player.max_hit_points) * 100
  const xpToNextLevel = player.level * 1000
  const xpProgress = (player.experience_points / xpToNextLevel) * 100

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

  const stats = [
    { label: "STR", value: player.strength },
    { label: "DEX", value: player.dexterity },
    { label: "CON", value: player.constitution },
    { label: "INT", value: player.intelligence },
    { label: "WIS", value: player.wisdom },
    { label: "CHA", value: player.charisma },
  ]

  return (
    <Card className="bg-card border-border">
      <CardHeader 
        className={cn(
          "pb-2 cursor-pointer transition-colors hover:bg-muted/30",
          compact ? "pt-2 px-3" : "pt-3 px-4"
        )}
        onClick={() => setExpanded(!expanded)}
      >
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className={cn("text-primary", compact ? "text-sm" : "text-base")}>
              {player.character_name}
            </CardTitle>
            <div className={cn("text-muted-foreground", compact ? "text-[10px]" : "text-xs")}>
              Level {player.level} {player.character_race} {player.character_class}
            </div>
          </div>
          {compact && (
            expanded ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />
          )}
        </div>
      </CardHeader>

      <CardContent className={cn("space-y-3", compact ? "px-3 pb-3" : "px-4 pb-4")}>
        {/* HP Bar - Always visible */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <div className="flex items-center gap-1.5">
              <Heart className={cn("w-3.5 h-3.5", hpColor)} />
              <span className="text-foreground font-medium">Health</span>
            </div>
            <span className={cn("font-bold", hpColor)}>
              {player.hit_points}/{player.max_hit_points}
            </span>
          </div>
          <Progress value={hpPercentage} className={cn("h-2.5", hpBarColor)} />
        </div>

        {/* XP Bar - Always visible */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <div className="flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-chart-5" />
              <span className="text-foreground font-medium">Experience</span>
            </div>
            <span className="text-muted-foreground">
              {player.experience_points}/{xpToNextLevel}
            </span>
          </div>
          <Progress value={Math.min(xpProgress, 100)} className="h-2 [&>div]:bg-chart-5" />
        </div>

        {expanded && (
          <>
            {/* Quick Stats */}
            <div className="grid grid-cols-3 gap-2 text-xs">
              <div className="flex items-center gap-1.5 p-2 rounded-md bg-muted/50">
                <Shield className="w-3.5 h-3.5 text-muted-foreground" />
                <div>
                  <div className="text-[10px] text-muted-foreground">AC</div>
                  <div className="font-bold text-foreground">{player.armor_class}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 p-2 rounded-md bg-muted/50">
                <Sword className="w-3.5 h-3.5 text-primary" />
                <div>
                  <div className="text-[10px] text-muted-foreground">Gold</div>
                  <div className="font-bold text-primary">{player.gold}</div>
                </div>
              </div>
              <div className="flex items-center gap-1.5 p-2 rounded-md bg-muted/50">
                <Sparkles className="w-3.5 h-3.5 text-chart-3" />
                <div>
                  <div className="text-[10px] text-muted-foreground">Level</div>
                  <div className="font-bold text-foreground">{player.level}</div>
                </div>
              </div>
            </div>

            {/* Ability Scores */}
            <div className="grid grid-cols-6 gap-1">
              {stats.map((stat) => {
                const modifier = getAbilityModifier(stat.value)
                return (
                  <div 
                    key={stat.label} 
                    className="p-1.5 rounded-md bg-muted/30 text-center"
                  >
                    <div className="text-[9px] text-muted-foreground font-medium">
                      {stat.label}
                    </div>
                    <div className="text-sm font-bold text-foreground">
                      {stat.value}
                    </div>
                    <div className={cn(
                      "text-[10px] font-medium",
                      modifier >= 0 ? "text-accent" : "text-destructive"
                    )}>
                      {formatModifier(modifier)}
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Location */}
            <div className="flex items-center gap-2 p-2 rounded-md bg-muted/30">
              <MapPin className="w-4 h-4 text-primary" />
              <span className="text-sm text-foreground">{player.location || "Rivervale"}</span>
            </div>

            {/* Background & Alignment */}
            {(player.background || player.alignment) && (
              <div className="flex flex-wrap gap-1.5">
                {player.background && (
                  <Badge variant="secondary" className="text-[10px]">
                    {player.background}
                  </Badge>
                )}
                {player.alignment && (
                  <Badge variant="outline" className="text-[10px]">
                    {player.alignment}
                  </Badge>
                )}
              </div>
            )}
          </>
        )}
      </CardContent>
    </Card>
  )
}
