"use client"

import type { Enemy } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Swords } from "lucide-react"
import { cn } from "@/lib/utils"

interface CombatPanelProps {
  enemies: Enemy[]
  isInCombat: boolean
  className?: string
}

function statusPill(enemy: Enemy): string {
  if (enemy.current_hp <= 0) return "Down"
  if (enemy.current_hp * 4 <= enemy.max_hp) return "Bloodied"
  if (enemy.current_hp * 2 <= enemy.max_hp) return "Wounded"
  return "Standing"
}

export function CombatPanel({ enemies, isInCombat, className }: CombatPanelProps) {
  if (!isInCombat || enemies.length === 0) return null

  return (
    <Card className={cn("bg-[#251824] text-rose-50 border-rose-300/60", className)}>
      <CardHeader className="pb-2 pt-3 px-3 bg-destructive/5">
        <CardTitle className="text-sm text-rose-200 flex items-center gap-2">
          <Swords aria-hidden className="w-4 h-4" />
          Combat
        </CardTitle>
      </CardHeader>
      <CardContent role="status" aria-label="Enemy health" className="px-3 pb-3 space-y-2">
        {enemies.map((enemy, idx) => (
          <div
            key={idx}
            className="min-h-11 rounded-md border border-destructive/20 bg-destructive/5 px-2 py-2 flex flex-col justify-center gap-1"
          >
            <div className="flex items-center justify-between gap-2 min-h-6">
              <span className="text-sm font-medium truncate">{enemy.name}</span>
              <Badge variant="outline" className="text-xs shrink-0">
                AC {enemy.armor_class}
              </Badge>
            </div>
            <div className="flex items-center justify-between gap-2">
              <span className="text-sm tabular-nums text-rose-100">
                {enemy.current_hp}/{enemy.max_hp} HP
              </span>
              <Badge variant="secondary" className="text-xs">
                {statusPill(enemy)}
              </Badge>
            </div>
            <div className="h-2 bg-muted rounded-full overflow-hidden">
              <div
                className="h-full bg-rose-300 rounded-full motion-safe:transition-all"
                style={{
                  width: `${Math.max(0, Math.min(100, (enemy.current_hp / enemy.max_hp) * 100))}%`,
                }}
              />
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  )
}