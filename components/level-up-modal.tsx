"use client"

import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Sparkles, TrendingUp, Heart, Zap, BookOpen } from "lucide-react"
import type { LevelUpReward } from "@/lib/types"

interface LevelUpModalProps {
  reward: LevelUpReward
  characterName: string
  characterClass: string
  onClose: () => void
}

export function LevelUpModal({ reward, characterName, characterClass, onClose }: LevelUpModalProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 animate-in fade-in">
      <Card className="w-full max-w-2xl bg-gradient-to-br from-amber-900 to-stone-900 border-4 border-amber-500 shadow-2xl shadow-amber-500/50">
        <CardHeader className="text-center border-b-2 border-amber-500/30 pb-4">
          <div className="flex justify-center mb-4">
            <div className="relative">
              <Sparkles className="w-24 h-24 text-amber-400 animate-pulse" />
              <div className="absolute inset-0 flex items-center justify-center">
                <span className="text-4xl font-bold text-white">{reward.level}</span>
              </div>
            </div>
          </div>
          <CardTitle className="text-3xl font-bold text-amber-100">🎉 LEVEL UP! 🎉</CardTitle>
          <p className="text-amber-200 text-lg mt-2">
            {characterName} has reached <strong>Level {reward.level}</strong>!
          </p>
          <p className="text-stone-300 text-sm">{characterClass} Advancement</p>
        </CardHeader>
        <CardContent className="p-6 space-y-6">
          {/* HP Increase */}
          <div className="flex items-center gap-4 p-4 rounded-lg bg-red-500/20 border border-red-500/40">
            <Heart className="w-8 h-8 text-red-400" />
            <div>
              <div className="text-red-200 font-bold text-lg">Hit Points Increased!</div>
              <div className="text-stone-300">+{reward.hp_gain} Maximum HP</div>
            </div>
          </div>

          {/* Stat Increases */}
          {Object.keys(reward.stat_increases).length > 0 && (
            <div className="p-4 rounded-lg bg-blue-500/20 border border-blue-500/40">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-6 h-6 text-blue-400" />
                <div className="text-blue-200 font-bold text-lg">Ability Score Improvements</div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {Object.entries(reward.stat_increases).map(([stat, increase]) => (
                  <Badge key={stat} variant="outline" className="bg-blue-500/10 border-blue-400 text-blue-200 py-2">
                    {stat.toUpperCase()}: +{increase}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* New Spells */}
          {reward.new_spells.length > 0 && (
            <div className="p-4 rounded-lg bg-purple-500/20 border border-purple-500/40">
              <div className="flex items-center gap-2 mb-3">
                <BookOpen className="w-6 h-6 text-purple-400" />
                <div className="text-purple-200 font-bold text-lg">New Spells Learned!</div>
              </div>
              <div className="space-y-2">
                {reward.new_spells.map((spell) => (
                  <div key={spell} className="flex items-center gap-2 p-2 rounded bg-purple-500/10">
                    <Sparkles className="w-4 h-4 text-purple-300" />
                    <span className="text-purple-100">{spell}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* New Abilities */}
          {reward.new_abilities.length > 0 && (
            <div className="p-4 rounded-lg bg-amber-500/20 border border-amber-500/40">
              <div className="flex items-center gap-2 mb-3">
                <Zap className="w-6 h-6 text-amber-400" />
                <div className="text-amber-200 font-bold text-lg">New Abilities Unlocked!</div>
              </div>
              <div className="space-y-2">
                {reward.new_abilities.map((ability) => (
                  <div key={ability} className="p-3 rounded bg-amber-500/10 border border-amber-500/20">
                    <p className="text-amber-100">{ability}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Class Features */}
          {reward.features.length > 0 && (
            <div className="p-4 rounded-lg bg-emerald-500/20 border border-emerald-500/40">
              <div className="text-emerald-200 font-bold text-lg mb-3">Class Features</div>
              <div className="space-y-2">
                {reward.features.map((feature) => (
                  <div key={feature} className="text-emerald-100 text-sm border-l-2 border-emerald-400 pl-3 py-1">
                    {feature}
                  </div>
                ))}
              </div>
            </div>
          )}

          <Button
            onClick={onClose}
            className="w-full bg-amber-500 hover:bg-amber-600 text-white font-bold py-3 text-lg"
          >
            Continue Adventure →
          </Button>
        </CardContent>
      </Card>
    </div>
  )
}
