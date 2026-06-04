"use client"

import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Users, Heart, Shield, Crown } from "lucide-react"
import { cn } from "@/lib/utils"

interface PartyPanelProps {
  players: Player[]
  currentPlayerId: string
  className?: string
}

export function PartyPanel({ players, currentPlayerId, className }: PartyPanelProps) {
  return (
    <Card className={cn("bg-card border-border", className)}>
      <CardHeader className="pb-2 pt-3 px-3">
        <CardTitle className="text-sm text-foreground flex items-center gap-2">
          <Users className="w-4 h-4 text-chart-3" />
          Party
          <Badge variant="secondary" className="text-[10px] ml-auto">
            {players.length}
          </Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="px-3 pb-3">
        <ScrollArea className="h-[150px]">
          <div className="space-y-2">
            {players.map((player) => {
              const hpPercentage = (player.hit_points / player.max_hit_points) * 100
              const isCurrentPlayer = player.id === currentPlayerId
              
              return (
                <div 
                  key={player.id} 
                  className={cn(
                    "p-2 rounded-md transition-colors",
                    "bg-muted/30",
                    isCurrentPlayer && "border border-primary/30 bg-primary/5"
                  )}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      {isCurrentPlayer && (
                        <Crown className="w-3 h-3 text-primary" />
                      )}
                      <span className="text-xs font-medium text-foreground">
                        {player.character_name}
                      </span>
                    </div>
                    <Badge variant="outline" className="text-[10px]">
                      L{player.level}
                    </Badge>
                  </div>
                  
                  <div className="text-[10px] text-muted-foreground mb-1.5">
                    {player.character_race} {player.character_class}
                  </div>
                  
                  {/* HP Bar */}
                  <div className="flex items-center gap-2">
                    <Heart className={cn(
                      "w-3 h-3",
                      hpPercentage < 25 ? "text-destructive" : 
                      hpPercentage < 50 ? "text-primary" : 
                      "text-accent"
                    )} />
                    <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                      <div 
                        className={cn(
                          "h-full transition-all duration-300 rounded-full",
                          hpPercentage < 25 ? "bg-destructive" : 
                          hpPercentage < 50 ? "bg-primary" : 
                          "bg-accent"
                        )}
                        style={{ width: `${hpPercentage}%` }}
                      />
                    </div>
                    <span className="text-[10px] text-muted-foreground min-w-[40px] text-right">
                      {player.hit_points}/{player.max_hit_points}
                    </span>
                  </div>
                </div>
              )
            })}
          </div>
        </ScrollArea>
      </CardContent>
    </Card>
  )
}
