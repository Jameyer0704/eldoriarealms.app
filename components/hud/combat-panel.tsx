"use client"

import type { Enemy } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Skull, Shield, Swords, AlertTriangle } from "lucide-react"
import { cn } from "@/lib/utils"

interface CombatPanelProps {
  enemies: Enemy[]
  isInCombat: boolean
  className?: string
}

export function CombatPanel({ enemies, isInCombat, className }: CombatPanelProps) {
  if (!isInCombat || enemies.length === 0) {
    return null
  }

  return (
    <Card className={cn(
      "bg-card border-destructive/30 animate-in fade-in slide-in-from-top duration-300",
      className
    )}>
      <CardHeader className="pb-2 pt-3 px-3 bg-destructive/5">
        <CardTitle className="text-sm text-destructive flex items-center gap-2">
          <Swords className="w-4 h-4 animate-pulse" />
          Combat Encounter
          <Badge variant="destructive" className="text-[10px] ml-auto animate-pulse">
            IN COMBAT
          </Badge>
        </CardTitle>
      </CardHeader>
      
      <CardContent className="px-3 pb-3">
        <div className="space-y-2">
          {enemies.map((enemy, idx) => {
            const hpPercentage = (enemy.current_hp / enemy.max_hp) * 100
            const isDangerous = hpPercentage > 50
            const isWounded = hpPercentage <= 50 && hpPercentage > 25
            const isCritical = hpPercentage <= 25
            
            return (
              <div 
                key={idx} 
                className={cn(
                  "p-3 rounded-md transition-colors",
                  "bg-destructive/5 border border-destructive/20",
                  isCritical && "border-accent/50 bg-accent/5"
                )}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Skull className={cn(
                      "w-4 h-4",
                      isCritical ? "text-accent" : "text-destructive"
                    )} />
                    <span className="text-sm font-medium text-foreground">
                      {enemy.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <Shield className="w-3 h-3 text-muted-foreground" />
                    <span className="text-xs text-muted-foreground">
                      AC {enemy.armor_class}
                    </span>
                  </div>
                </div>
                
                {/* HP Bar */}
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-[10px]">
                    <span className="text-muted-foreground">Health</span>
                    <span className={cn(
                      "font-medium",
                      isCritical ? "text-accent" : 
                      isWounded ? "text-primary" : 
                      "text-destructive"
                    )}>
                      {enemy.current_hp}/{enemy.max_hp}
                    </span>
                  </div>
                  <div className="h-2 bg-muted rounded-full overflow-hidden">
                    <div 
                      className={cn(
                        "h-full transition-all duration-300 rounded-full",
                        isCritical ? "bg-accent" : 
                        isWounded ? "bg-primary" : 
                        "bg-destructive"
                      )}
                      style={{ width: `${hpPercentage}%` }}
                    />
                  </div>
                </div>
                
                {/* Status indicators */}
                <div className="flex items-center gap-1 mt-2">
                  {isCritical && (
                    <Badge variant="outline" className="text-[9px] border-accent/50 text-accent">
                      <AlertTriangle className="w-2.5 h-2.5 mr-1" />
                      Bloodied
                    </Badge>
                  )}
                  {isDangerous && (
                    <Badge variant="outline" className="text-[9px] border-destructive/50 text-destructive">
                      Dangerous
                    </Badge>
                  )}
                </div>
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}
