"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { TrendingUp, Heart, Zap, BookOpen } from "lucide-react"
import type { LevelUpReward } from "@/lib/types"

interface LevelUpModalProps {
  reward: LevelUpReward
  characterName: string
  characterClass: string
  onClose: () => void
}

export function LevelUpModal({ reward, characterName, characterClass, onClose }: LevelUpModalProps) {
  return (
    <Card className="w-full border-primary/40 bg-card/95">
      <CardHeader className="pb-2">
        <CardTitle className="font-display text-xl">Level {reward.level}</CardTitle>
        <p className="text-sm text-muted-foreground">
          {characterName} · {characterClass}
        </p>
      </CardHeader>
      <CardContent className="space-y-4 pb-4">
        <div className="flex items-center gap-3 text-sm">
          <Heart className="size-4 text-destructive shrink-0" />
          <span>+{reward.hp_gain} Maximum HP</span>
        </div>

        {Object.keys(reward.stat_increases).length > 0 && (
          <div className="flex flex-wrap gap-2">
            {Object.entries(reward.stat_increases).map(([stat, increase]) => (
              <Badge key={stat} variant="outline">
                {stat.toUpperCase()}: +{increase}
              </Badge>
            ))}
          </div>
        )}

        {reward.new_spells.length > 0 && (
          <div className="text-sm space-y-1">
            <div className="flex items-center gap-2 font-medium">
              <BookOpen className="size-4" />
              New spells
            </div>
            {reward.new_spells.map((spell) => (
              <p key={spell} className="text-muted-foreground pl-6">
                {spell}
              </p>
            ))}
          </div>
        )}

        {reward.new_abilities.length > 0 && (
          <div className="text-sm space-y-1">
            <div className="flex items-center gap-2 font-medium">
              <Zap className="size-4" />
              New abilities
            </div>
            {reward.new_abilities.map((ability) => (
              <p key={ability} className="text-muted-foreground pl-6">
                {ability}
              </p>
            ))}
          </div>
        )}

        {reward.features.length > 0 && (
          <div className="text-sm space-y-1">
            <div className="flex items-center gap-2 font-medium">
              <TrendingUp className="size-4" />
              Class features
            </div>
            {reward.features.map((feature) => (
              <p key={feature} className="text-muted-foreground pl-6 border-l-2 border-primary/30">
                {feature}
              </p>
            ))}
          </div>
        )}

        <Button type="button" className="w-full min-h-11" onClick={onClose}>
          Close
        </Button>
      </CardContent>
    </Card>
  )
}