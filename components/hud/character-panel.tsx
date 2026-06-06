"use client"

import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Heart, Shield, Star } from "lucide-react"
import { cn } from "@/lib/utils"
import { abilityModifier, proficiencyBonus, xpForNextLevel, xpProgress } from "@/lib/game/progression"
import { getAllSkillBonuses } from "@/lib/game/skills"
import type { AbilityName, Proficiencies } from "@/lib/game/skills"

interface CharacterPanelProps {
  player: Player
  compact?: boolean
  effectiveArmorClass?: number
}

// Skills shown in the compact HUD skill list (ordered by gameplay importance)
const HUD_SKILLS = [
  "perception",
  "stealth",
  "persuasion",
  "athletics",
  "arcana",
] as const

// Human-readable skill labels
const SKILL_LABELS: Record<string, string> = {
  perception: "Perception",
  stealth: "Stealth",
  persuasion: "Persuasion",
  athletics: "Athletics",
  arcana: "Arcana",
}

// Ability score display order + labels
const ABILITIES: { key: keyof Pick<Player, "strength" | "dexterity" | "constitution" | "intelligence" | "wisdom" | "charisma">; label: string; abbr: string }[] = [
  { key: "strength",     label: "Strength",     abbr: "STR" },
  { key: "dexterity",    label: "Dexterity",    abbr: "DEX" },
  { key: "constitution", label: "Constitution", abbr: "CON" },
  { key: "intelligence", label: "Intelligence", abbr: "INT" },
  { key: "wisdom",       label: "Wisdom",       abbr: "WIS" },
  { key: "charisma",     label: "Charisma",     abbr: "CHA" },
]

function formatMod(mod: number): string {
  return mod >= 0 ? `+${mod}` : `${mod}`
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

  // ── Derived values ────────────────────────────────────────────────────────
  const profBonus = proficiencyBonus(player.level)

  // XP progress bar toward next level
  const xpProgressValue = xpProgress(player.level, player.experience_points)
  const xpNextLevelThreshold = player.level < 20 ? xpForNextLevel(player.level) : null
  const xpBarPercent = Math.round(xpProgressValue * 100)

  // Ability modifiers
  const abilityMods: Record<AbilityName, number> = {
    strength:     abilityModifier(player.strength),
    dexterity:    abilityModifier(player.dexterity),
    constitution: abilityModifier(player.constitution),
    intelligence: abilityModifier(player.intelligence),
    wisdom:       abilityModifier(player.wisdom),
    charisma:     abilityModifier(player.charisma),
  }

  // Skill bonuses — assume no tracked proficiencies on player, so build a
  // best-effort empty proficiencies object. The HUD shows raw ability-mod
  // baselines unless the player has explicit proficiency data.
  const emptyProficiencies: Proficiencies = {
    skills: [],
    savingThrows: [],
    weapons: [],
    armor: [],
    tools: [],
    languages: [],
  }
  const allSkillBonuses = getAllSkillBonuses(
    player.character_class ?? "",
    emptyProficiencies,
    abilityMods,
    profBonus,
  )
  const hudSkillBonuses = HUD_SKILLS.map(
    (name) => allSkillBonuses.find((s) => s.name === name)!,
  )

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
        {/* ── Health ── */}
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

        {/* ── Armor Class ── */}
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

        {/* ── Ability Scores ── */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
            Ability Scores
          </p>
          <div className="grid grid-cols-3 gap-1.5">
            {ABILITIES.map(({ key, abbr }) => {
              const score = player[key] as number
              const mod = abilityModifier(score)
              return (
                <div
                  key={key}
                  className="flex flex-col items-center p-1.5 rounded-md bg-muted/40 gap-0.5"
                >
                  <span className="text-[9px] font-semibold uppercase tracking-widest text-muted-foreground">
                    {abbr}
                  </span>
                  <span className="text-sm font-bold leading-none">{score}</span>
                  <span
                    className={cn(
                      "text-[10px] font-mono leading-none",
                      mod > 0 ? "text-accent" : mod < 0 ? "text-destructive" : "text-muted-foreground",
                    )}
                  >
                    {formatMod(mod)}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* ── Proficiency Bonus ── */}
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-muted/30">
          <div className="flex items-center gap-2">
            <Star className="size-3.5 text-chart-3" />
            <span className="text-xs font-medium">Proficiency Bonus</span>
          </div>
          <span className="text-xs font-mono font-semibold text-chart-3">{formatMod(profBonus)}</span>
        </div>

        {/* ── Key Skills ── */}
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
            Key Skills
          </p>
          <div className="space-y-1">
            {hudSkillBonuses.map((skill) => (
              <div key={skill.name} className="flex items-center justify-between text-xs">
                <span className="text-muted-foreground">{SKILL_LABELS[skill.name] ?? skill.name}</span>
                <span
                  className={cn(
                    "font-mono font-semibold",
                    skill.bonus > 0 ? "text-accent" : skill.bonus < 0 ? "text-destructive" : "text-muted-foreground",
                  )}
                >
                  {formatMod(skill.bonus)}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* ── XP Progress Bar ── */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="text-muted-foreground">XP</span>
            {player.level < 20 ? (
              <span className="font-mono text-[10px]">
                {player.experience_points} / {xpNextLevelThreshold}
              </span>
            ) : (
              <span className="font-mono text-[10px] text-chart-3">MAX</span>
            )}
          </div>
          <Progress value={xpBarPercent} className="h-1.5 [&>div]:bg-chart-3" />
          {player.level < 20 && (
            <p className="text-[9px] text-muted-foreground text-right">
              {Math.max(0, xpForNextLevel(player.level) - player.experience_points)} XP to next level
            </p>
          )}
        </div>

        {/* ── Gold ── */}
        <div className="p-2 rounded bg-muted/30">
          <p className="text-[10px] text-muted-foreground">Gold</p>
          <p className="text-sm font-semibold">{player.gold} gp</p>
        </div>
      </CardContent>
    </Card>
  )
}
