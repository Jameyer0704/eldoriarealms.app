"use client"

import { useState, useMemo, type ReactNode } from "react"
import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Heart, Shield, Star, ChevronDown, ChevronRight, Zap } from "lucide-react"
import { cn } from "@/lib/utils"
import { abilityModifier, proficiencyBonus, xpForNextLevel, xpProgress } from "@/lib/game/progression"
import { flatBonusesFromDmSkills, getAllSkillBonuses } from "@/lib/game/skills"
import type { AbilityName, Proficiencies, SkillName } from "@/lib/game/skills"
import { CANONICAL_RACES } from "@/lib/game/content/races"
import { CANONICAL_CLASSES } from "@/lib/game/content/classes"
import { characterMetaFromConditions, visibleConditions } from "@/lib/game/character-meta"
import {
  findStoryBackgroundByDbName,
  getStoryBackground,
  getStoryHeart,
  resolveStoryBackgroundId,
  resolveStoryHeart,
} from "@/lib/game/story-picks"
import { backgroundSkillBonuses } from "@/lib/game/story-picks"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { Info } from "lucide-react"
import { HeroPortrait } from "@/components/game/hero-portrait"
import { DndTerm } from "@/components/dnd-term"
import { GOLD_UNIT_TIP, formatGoldLabel } from "@/lib/game/gold-label"
import { formatAppearanceSummary, lineageToCharacterRace } from "@/lib/game/appearance"
import type { CharacterMeta } from "@/lib/game/character-meta"
import { Drawer, DrawerContent, DrawerTitle } from "@/components/ui/drawer"
import { Button } from "@/components/ui/button"
import { AppearanceStudio } from "@/components/character/appearance-studio"
import { CharacterPortraitPreview, type PortraitLook } from "@/components/character-portrait-preview"
import { updateCharacterAppearance } from "@/app/actions/character-actions"
import { toast } from "sonner"

interface CharacterPanelProps {
  player: Player
  compact?: boolean
  effectiveArmorClass?: number
  sessionId?: string
  onAppearanceSaved?: () => void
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

/** Normalize a skill name for comparison: lowercase, no spaces, camelCase → lowercase */
function normalizeSkillName(name: string): string {
  // "Sleight of Hand" → "sleightofhand"; "stealth" → "stealth"
  return name.toLowerCase().replace(/[\s_-]/g, "")
}

/** Build a Proficiencies object from the player's stored proficient_skills array */
function buildProficiencies(player: Player): Proficiencies {
  const playerSkills = player.proficient_skills ?? []
  const playerSaves = player.proficient_saves ?? []

  // The skills module uses camelCase SkillName keys. Map incoming DB values.
  const SKILL_NAME_MAP: Record<string, SkillName> = {
    "acrobatics": "acrobatics",
    "animalhandling": "animalHandling",
    "animal handling": "animalHandling",
    "arcana": "arcana",
    "athletics": "athletics",
    "deception": "deception",
    "history": "history",
    "insight": "insight",
    "intimidation": "intimidation",
    "investigation": "investigation",
    "medicine": "medicine",
    "nature": "nature",
    "perception": "perception",
    "performance": "performance",
    "persuasion": "persuasion",
    "religion": "religion",
    "sleightofhand": "sleightOfHand",
    "sleight of hand": "sleightOfHand",
    "stealth": "stealth",
    "survival": "survival",
  }

  const SAVE_NAME_MAP: Record<string, AbilityName> = {
    strength: "strength",
    dexterity: "dexterity",
    constitution: "constitution",
    intelligence: "intelligence",
    wisdom: "wisdom",
    charisma: "charisma",
  }

  const skills: SkillName[] = []
  for (const s of playerSkills) {
    const key = normalizeSkillName(s)
    const mapped = SKILL_NAME_MAP[key] ?? SKILL_NAME_MAP[s.toLowerCase()]
    if (mapped && !skills.includes(mapped)) skills.push(mapped)
  }

  const savingThrows: AbilityName[] = []
  for (const s of playerSaves) {
    const mapped = SAVE_NAME_MAP[s.toLowerCase()]
    if (mapped && !savingThrows.includes(mapped)) savingThrows.push(mapped)
  }

  return {
    skills,
    savingThrows,
    weapons: [],
    armor: [],
    tools: [],
    languages: [],
  }
}

/** Collapsible section wrapper */
function CollapsibleSection({
  title,
  defaultOpen = false,
  children,
}: {
  title: string
  defaultOpen?: boolean
  children: ReactNode
}) {
  const [open, setOpen] = useState(defaultOpen)
  return (
    <div className="rounded-lg border border-border/60 bg-muted/20 overflow-hidden">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="w-full min-h-11 flex items-center justify-between px-3 py-2 text-xs font-semibold text-left hover:bg-muted/40 transition-colors"
      >
        <span className="text-muted-foreground uppercase tracking-wide">{title}</span>
        {open ? (
          <ChevronDown className="size-3 text-muted-foreground shrink-0" />
        ) : (
          <ChevronRight className="size-3 text-muted-foreground shrink-0" />
        )}
      </button>
      {open && (
        <div className="px-3 pb-3 space-y-2">
          {children}
        </div>
      )}
    </div>
  )
}

export function CharacterPanel({
  player,
  compact = false,
  effectiveArmorClass: effectiveAC,
  sessionId,
  onAppearanceSaved,
}: CharacterPanelProps) {
  const [restyleOpen, setRestyleOpen] = useState(false)
  const [restyleMeta, setRestyleMeta] = useState<CharacterMeta | null>(null)
  const [savingLook, setSavingLook] = useState(false)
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

  const sheetMeta = characterMetaFromConditions(player.conditions)

  const portraitLook = useMemo((): PortraitLook => {
    if (!sheetMeta) return {}
    const app = sheetMeta.appearance
    return {
      gender: sheetMeta.gender,
      name: player.character_name ?? undefined,
      archetypeTitle: sheetMeta.archetypeTitle,
      characterClass: player.character_class ?? undefined,
      characterRace: player.character_race
        ?? (app?.lineage ? lineageToCharacterRace(app.lineage) : undefined),
      hair: sheetMeta.hair,
      eyes: sheetMeta.eyes,
      skinTone: sheetMeta.skinTone,
      style: sheetMeta.style,
      palette: sheetMeta.palette,
      hairLength: app?.hairLength,
      hairStyle: app?.hairStyle,
      eyeShape: app?.eyeShape,
      lineage: app?.lineage,
      features: app?.features,
      attire: app?.attire,
    }
  }, [
    sheetMeta?.gender,
    sheetMeta?.archetypeTitle,
    sheetMeta?.hair,
    sheetMeta?.eyes,
    sheetMeta?.skinTone,
    sheetMeta?.style,
    sheetMeta?.palette,
    sheetMeta?.appearance,
    player.character_name,
    player.character_class,
    player.character_race,
  ])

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

  // Build proficiencies from stored player data (not an empty placeholder)
  const proficiencies = buildProficiencies(player)

  const flatBg = flatBonusesFromDmSkills(backgroundSkillBonuses(sheetMeta, player))

  const allSkillBonuses = getAllSkillBonuses(
    player.character_class ?? "",
    proficiencies,
    abilityMods,
    profBonus,
    flatBg,
  )
  const hudSkillBonuses = HUD_SKILLS.map(
    (name) => allSkillBonuses.find((s) => s.name === name)!,
  )

  // ── Canonical content lookups ─────────────────────────────────────────────
  const raceKey = (player.character_race ?? "").toLowerCase()
  const classKey = (player.character_class ?? "").toLowerCase()
  const storyBgId = resolveStoryBackgroundId(sheetMeta, player)
  const storyBg = storyBgId ? getStoryBackground(storyBgId) : findStoryBackgroundByDbName(player.background)
  const storyHeartId = resolveStoryHeart(sheetMeta, player)
  const storyHeart = storyHeartId ? getStoryHeart(storyHeartId) : null

  const raceData = CANONICAL_RACES[raceKey]
  const classData = CANONICAL_CLASSES[classKey]
  // Class features filtered to current level
  const classFeatures = classData?.features.filter((f) => f.level <= player.level) ?? []

  // ── Spell slots ───────────────────────────────────────────────────────────
  const spellSlots = player.spell_slots ?? {}
  const spellSlotsMax = player.spell_slots_max ?? {}
  const hasSpellSlots = Object.keys(spellSlotsMax).some((k) => (spellSlotsMax[k] ?? 0) > 0)

  const conditions = visibleConditions(player.conditions)

  const openRestyle = () => {
    if (!sheetMeta) return
    setRestyleMeta({ ...sheetMeta })
    setRestyleOpen(true)
  }

  const saveRestyle = async (meta: CharacterMeta) => {
    if (!sessionId) return
    setSavingLook(true)
    try {
      const result = await updateCharacterAppearance({ session_id: sessionId, meta })
      if (!result.ok) {
        toast.error("Couldn't save your look. Try again.")
        return
      }
      toast.success("Look saved")
      setRestyleOpen(false)
      onAppearanceSaved?.()
    } finally {
      setSavingLook(false)
    }
  }

  return (
    <TooltipProvider delayDuration={200}>
    <>
    <Card className="border-primary/20">
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between gap-3">
          <HeroPortrait player={player} size={52} />
          <div className="flex-1 min-w-0">
            <CardTitle className="text-lg truncate">{player.character_name}</CardTitle>
            <p className="text-xs text-muted-foreground mt-1">
              {player.character_class} · {player.character_race}
            </p>
          </div>
          <Badge className="bg-primary/20 text-primary">Level {player.level}</Badge>
        </div>
      </CardHeader>

      <CardContent className="space-y-4">
        {sheetMeta && sessionId && (
          <div className="space-y-2 rounded-lg border border-border/60 bg-muted/20 p-3">
            <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">Look</p>
            <p className="text-sm line-clamp-3 text-foreground/90">{formatAppearanceSummary(sheetMeta)}</p>
            <Button type="button" variant="outline" className="w-full min-h-11" onClick={openRestyle}>
              Restyle
            </Button>
          </div>
        )}

        {/* ── Conditions ── */}
        {conditions.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {conditions.map((c) => (
              <Badge key={c} variant="destructive" className="text-[10px]">
                {c}
              </Badge>
            ))}
          </div>
        )}

        {/* ── Health ── */}
        <div className="space-y-2">
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center gap-2">
              <Heart className={cn("size-4", hpColor)} />
              <span className="font-medium">Vitality</span>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    type="button"
                    className="min-h-11 min-w-11 inline-flex items-center justify-center text-muted-foreground hover:text-primary"
                    aria-label="What is Vitality?"
                  >
                    <Info className="size-3.5" />
                  </button>
                </TooltipTrigger>
                <TooltipContent className="max-w-[220px] text-xs leading-relaxed">
                  Your heroine&apos;s wellbeing. When it hits zero, the story turns dangerous—fate may ask for a dice moment to see what happens next.
                </TooltipContent>
              </Tooltip>
              {player.is_dying && (
                <Badge variant="destructive" className="text-[9px] animate-pulse">Dying</Badge>
              )}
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

        {/* ── Spell Slots ── */}
        {hasSpellSlots && (
          <div className="space-y-1.5">
            <div className="flex items-center gap-1.5">
              <Zap className="size-3.5 text-chart-3" />
              <p className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                Spell Slots
              </p>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {Object.entries(spellSlotsMax)
                .filter(([, max]) => (max ?? 0) > 0)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([level, max]) => {
                  return (
                    <div key={level} className="flex flex-col items-center gap-0.5 min-w-[28px]">
                      <span className="text-[9px] text-muted-foreground">L{level}</span>
                      <div className="flex gap-0.5">
                        {Array.from({ length: max as number }).map((_, i) => (
                          <div
                            key={i}
                            className={cn(
                              "size-2.5 rounded-full border",
                              i < (spellSlots[level] ?? max)
                                ? "bg-chart-3/70 border-chart-3"
                                : "bg-muted border-border",
                            )}
                            title={`Level ${level} slot ${i + 1} — ${i < (spellSlots[level] ?? max) ? "available" : "expended"}`}
                          />
                        ))}
                      </div>
                      <span className="text-[9px] text-muted-foreground">
                        {spellSlots[level] ?? max}/{max}
                      </span>
                    </div>
                  )
                })}
            </div>
          </div>
        )}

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
                    <DndTerm term="modifier">{formatMod(mod)}</DndTerm>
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
                <span className={cn(
                  "text-muted-foreground",
                  skill.isProficient && "text-foreground font-medium",
                )}>
                  {SKILL_LABELS[skill.name] ?? skill.name}
                  {skill.isProficient && (
                    <span className="ml-1 text-chart-3">✦</span>
                  )}
                </span>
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
          <div className="flex items-center gap-1">
            <p className="text-[10px] text-muted-foreground">Gold</p>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  type="button"
                  className="min-h-11 min-w-11 inline-flex items-center justify-center text-muted-foreground hover:text-primary"
                  aria-label="What is gold?"
                >
                  <Info className="size-3.5" />
                </button>
              </TooltipTrigger>
              <TooltipContent className="max-w-[220px] text-xs leading-relaxed">
                {GOLD_UNIT_TIP}
              </TooltipContent>
            </Tooltip>
          </div>
          <p className="text-sm font-semibold">{formatGoldLabel(player.gold)}</p>
        </div>

        {/* ── Racial Traits ── */}
        {raceData && raceData.features.length > 0 && (
          <CollapsibleSection title={`${raceData.name} Traits`}>
            {raceData.features.map((f) => (
              <div key={f.name} className="space-y-0.5">
                <p className="text-xs font-medium text-foreground">{f.name}</p>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </CollapsibleSection>
        )}

        {/* ── Class Features ── */}
        {classFeatures.length > 0 && (
          <CollapsibleSection title="Class Features">
            {classFeatures.map((f) => (
              <div key={`${f.name}-${f.level}`} className="space-y-0.5">
                <div className="flex items-baseline justify-between gap-1">
                  <p className="text-xs font-medium text-foreground">{f.name}</p>
                  <span className="text-[9px] text-muted-foreground shrink-0">Lv {f.level}</span>
                </div>
                <p className="text-[10px] text-muted-foreground leading-relaxed">{f.description}</p>
              </div>
            ))}
          </CollapsibleSection>
        )}

        {storyBg && (
          <CollapsibleSection title={`Past: ${storyBg.label}`}>
            <p className="text-[11px] text-muted-foreground leading-relaxed">{storyBg.effect}</p>
          </CollapsibleSection>
        )}
        {storyHeart && (
          <CollapsibleSection title={`Heart: ${storyHeart.label}`}>
            <p className="text-[11px] text-muted-foreground leading-relaxed">{storyHeart.effect}</p>
          </CollapsibleSection>
        )}
      </CardContent>
    </Card>

    <Drawer open={restyleOpen} onOpenChange={setRestyleOpen}>
      <DrawerContent className="max-h-[var(--app-height,100dvh)] p-0">
        <DrawerTitle className="sr-only">Restyle your character</DrawerTitle>
        {restyleMeta && (
          <AppearanceStudio
            meta={restyleMeta}
            onChange={setRestyleMeta}
            intent="edit"
            submitting={savingLook}
            heroName={player.character_name ?? "Hero"}
            onHeroNameChange={() => {}}
            onBack={() => setRestyleOpen(false)}
            onSubmit={(meta) => void saveRestyle(meta)}
            portraitSlot={
              <CharacterPortraitPreview
                look={portraitLook}
                onPortraitUrl={(url) => setRestyleMeta((m) => (m ? { ...m, portraitUrl: url } : m))}
              />
            }
          />
        )}
      </DrawerContent>
    </Drawer>
    </>
    </TooltipProvider>
  )
}
