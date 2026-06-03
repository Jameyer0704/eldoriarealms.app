"use client"

import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { 
  Heart, 
  Shield, 
  Sparkles, 
} from "lucide-react"
import { useState } from "react"
import { cn } from "@/lib/utils"

interface CharacterPanelProps {
  player: Player
  compact?: boolean
}

export function CharacterPanel({ player, compact = false }: CharacterPanelProps) {
  const [expanded, setExpanded] = useState(!compact)

  const hpPercentage = (player.hitPoints / player.maxHitPoints) * 100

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
          <span className="font-semibold">{player.characterName}</span>
        </div>
        <Badge variant="outline" className="text-[10px]">Lv {player.level}</Badge>
        <div className="flex items-center gap-1 ml-auto">
          <Heart className="size-3 text-destructive" />
          <span>{player.hitPoints}/{player.maxHitPoints}</span>
        </div>
      </div>
    )
  }

  return (
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-lg">{player.characterName}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {player.characterClass} · {player.characterRace}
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
            <span className="text-xs font-mono">{player.hitPoints}/{player.maxHitPoints}</span>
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
          <span className="text-sm font-semibold">{player.armorClass}</span>
        </div>

        {/* Stats Summary */}
        <div className="grid grid-cols-2 gap-2 text-xs">
          <div className="p-2 rounded bg-muted/30">
            <p className="text-muted-foreground">Connected</p>
            <p className="font-semibold">{player.isConnected ? "Yes" : "No"}</p>
          </div>
          <div className="p-2 rounded bg-muted/30">
            <p className="text-muted-foreground">Session</p>
            <p className="font-semibold font-mono text-[10px]">{player.sessionId.slice(0, 8)}</p>
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
