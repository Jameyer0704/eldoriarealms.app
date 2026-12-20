"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import {
  CHARACTER_CLASSES,
  CHARACTER_RACES,
  SPELLCASTER_SPELLS,
  type Player,
  type CharacterClass,
  type CharacterRace,
  type CharacterBackground,
} from "@/lib/types"
import { createCharacter } from "@/app/actions/character-actions"
import { performAbilityScoreRolls } from "@/app/actions/dice-actions"
import { Dice6, Sparkles, Wand2, ChevronRight, Loader2 } from "lucide-react"
import { toast } from "sonner"
import {
  type CharacterGender,
  type LoveInterestPreference,
} from "@/lib/game/character-meta"
import {
  STORY_BACKGROUNDS,
  STORY_HEARTS,
  getStoryBackground,
  getStoryHeart,
  type StoryBackgroundId,
  type StoryHeart,
} from "@/lib/game/story-picks"
import {
  SPELLS_REQUIRED_COUNT,
  getSpellPickInfo,
  recommendedSpellsForClass,
  spellsPickStatus,
} from "@/lib/game/spell-picks"
import { SpellPickCard } from "@/components/spell-pick-card"
import { DndTerm } from "@/components/dnd-term"
import { QuickArchetypePicker } from "@/components/character/quick-archetype-picker"
import {
  heroArchetypeById,
  heroAppearance,
  type HeroArchetype,
} from "@/lib/game/hero-archetypes"
import {
  lineageForCharacterRace,
  presetAppearance,
  presetLegacyLook,
  type CharacterAppearance,
} from "@/lib/game/appearance"
import { presetIdForArchetype, selectionForPreset } from "@/lib/content/hero"
import { LivePortraitPreview } from "@/components/character-creator/live-portrait-preview"
import { AncestryPortrait } from "@/components/character-creator/ancestry-portrait"
import { CreatorSaveErrorCard } from "@/components/character-creator/creator-save-error-card"
import { CreatorMain, CreatorShell } from "@/components/character-creator/creator-shell"
import {
  bonusForStat,
  effectiveAbilityScores,
  formatModifier,
  STAT_KEYS,
} from "@/lib/character-creator/ability-scores"
import { AncestryRaceCard } from "@/components/character-creator/ancestry-race-card"
import { RaceAbilityBonusLine } from "@/components/character-creator/race-ability-bonus-line"
import { cn } from "@/lib/utils"

const CLASS_INFO: Record<
  string,
  { description: string; hitDie: string; primaryStat: string; savingThrows: string; isSpellcaster: boolean }
> = {
  Fighter: {
    description: "A master of martial combat, skilled with a variety of weapons and armor.",
    hitDie: "d10",
    primaryStat: "Strength or Dexterity",
    savingThrows: "Strength, Constitution",
    isSpellcaster: false,
  },
  Wizard: {
    description: "A scholarly magic-user capable of manipulating the structures of reality.",
    hitDie: "d6",
    primaryStat: "Intelligence",
    savingThrows: "Intelligence, Wisdom",
    isSpellcaster: true,
  },
  Rogue: {
    description: "A scoundrel who uses stealth and trickery to overcome obstacles.",
    hitDie: "d8",
    primaryStat: "Dexterity",
    savingThrows: "Dexterity, Intelligence",
    isSpellcaster: false,
  },
  Cleric: {
    description: "A priestly champion who wields divine magic in service of a higher power.",
    hitDie: "d8",
    primaryStat: "Wisdom",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
  Ranger: {
    description: "A warrior who combats threats on the edges of civilization.",
    hitDie: "d10",
    primaryStat: "Dexterity and Wisdom",
    savingThrows: "Strength, Dexterity",
    isSpellcaster: true,
  },
  Paladin: {
    description: "A holy warrior bound to a sacred oath.",
    hitDie: "d10",
    primaryStat: "Strength and Charisma",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
  Barbarian: {
    description: "A fierce warrior who can enter a battle rage.",
    hitDie: "d12",
    primaryStat: "Strength",
    savingThrows: "Strength, Constitution",
    isSpellcaster: false,
  },
  Bard: {
    description: "An inspiring magician whose power echoes the music of creation.",
    hitDie: "d8",
    primaryStat: "Charisma",
    savingThrows: "Dexterity, Charisma",
    isSpellcaster: true,
  },
  Druid: {
    description: "A priest of the Old Faith, wielding the powers of nature.",
    hitDie: "d8",
    primaryStat: "Wisdom",
    savingThrows: "Intelligence, Wisdom",
    isSpellcaster: true,
  },
  Monk: {
    description: "A master of martial arts, harnessing the power of body and soul.",
    hitDie: "d8",
    primaryStat: "Dexterity and Wisdom",
    savingThrows: "Strength, Dexterity",
    isSpellcaster: false,
  },
  Sorcerer: {
    description: "A spellcaster who draws on inherent magic from a gift or bloodline.",
    hitDie: "d6",
    primaryStat: "Charisma",
    savingThrows: "Constitution, Charisma",
    isSpellcaster: true,
  },
  Warlock: {
    description: "A wielder of magic derived from a bargain with an extraplanar entity.",
    hitDie: "d8",
    primaryStat: "Charisma",
    savingThrows: "Wisdom, Charisma",
    isSpellcaster: true,
  },
}

const RACE_INFO: Record<string, { description: string; traits: string[]; speed: number }> = {
  Human: {
    description: "Versatile and ambitious, humans are the most adaptable of races.",
    traits: ["Extra language"],
    speed: 30,
  },
  Elf: {
    description: "Elves are a magical people of otherworldly grace.",
    traits: ["Darkvision", "Fey Ancestry", "Trance"],
    speed: 30,
  },
  Dwarf: {
    description: "Bold and hardy, dwarves are known as skilled warriors and craftsmen.",
    traits: ["Darkvision", "Dwarven Resilience", "Stonecunning"],
    speed: 25,
  },
  Halfling: {
    description: "Small but brave, halflings are nimble and lucky.",
    traits: ["Lucky", "Brave", "Halfling Nimbleness"],
    speed: 25,
  },
  Dragonborn: {
    description: "Born of dragons, they walk proudly through a world that greets them with fear.",
    traits: ["Breath Weapon", "Damage Resistance"],
    speed: 30,
  },
  Tiefling: {
    description: "Tieflings are derived from human bloodlines touched by the lower planes.",
    traits: ["Darkvision", "Hellish Resistance", "Infernal Legacy"],
    speed: 30,
  },
  "Half-Elf": {
    description: "Half-elves combine the best qualities of their elf and human parents.",
    traits: ["Darkvision", "Fey Ancestry", "Skill Versatility"],
    speed: 30,
  },
  "Half-Orc": {
    description: "Half-orcs combine the best qualities of humans and orcs.",
    traits: ["Darkvision", "Relentless Endurance", "Savage Attacks"],
    speed: 30,
  },
  Gnome: {
    description: "Gnomes are small, curious, and inventive.",
    traits: ["Darkvision", "Gnome Cunning"],
    speed: 25,
  },
  Goliath: {
    description: "Goliaths are massive humanoids who live in the highest mountains.",
    traits: ["Natural Athlete", "Stone's Endurance", "Powerful Build"],
    speed: 30,
  },
  Aasimar: {
    description: "Aasimar bear celestial blood in their veins.",
    traits: ["Darkvision", "Celestial Resistance", "Healing Hands"],
    speed: 30,
  },
  Tabaxi: {
    description: "Tabaxi are feline humanoids with a love for exploration.",
    traits: ["Darkvision", "Feline Agility", "Cat's Claws"],
    speed: 30,
  },
}

const STARTING_EQUIPMENT: Record<string, string[]> = {
  Fighter: ["Longsword", "Shield", "Chain Mail", "Javelin x4", "Explorer's Pack"],
  Wizard: ["Quarterstaff", "Spellbook", "Arcane Focus", "Scholar's Pack", "Dagger"],
  Rogue: ["Rapier", "Shortbow", "Leather Armor", "Thieves' Tools", "Burglar's Pack"],
  Cleric: ["Mace", "Scale Mail", "Shield", "Holy Symbol", "Priest's Pack"],
  Ranger: ["Longbow", "Two Shortswords", "Leather Armor", "Explorer's Pack", "Arrows x20"],
  Paladin: ["Longsword", "Shield", "Chain Mail", "Holy Symbol", "Explorer's Pack"],
  Barbarian: ["Greataxe", "Two Handaxes", "Explorer's Pack", "Javelins x4"],
  Bard: ["Rapier", "Lute", "Leather Armor", "Diplomat's Pack", "Dagger"],
  Druid: ["Wooden Shield", "Scimitar", "Leather Armor", "Druidic Focus", "Explorer's Pack"],
  Monk: ["Shortsword", "Dart x10", "Dungeoneer's Pack"],
  Sorcerer: ["Light Crossbow", "Arcane Focus", "Dungeoneer's Pack", "Two Daggers"],
  Warlock: ["Light Crossbow", "Arcane Focus", "Scholar's Pack", "Leather Armor", "Dagger"],
}

/** Advanced builder step count (spells live on step 2; total never changes). */
export const ADVANCED_CREATOR_STEP_COUNT = 3
const TOTAL_STEPS = ADVANCED_CREATOR_STEP_COUNT

export interface AdvancedCharacterFlowProps {
  sessionId: string
  onBackToGuided: () => void
  onComplete: (player: Player) => void
}

export function AdvancedCharacterFlow({ sessionId, onBackToGuided, onComplete }: AdvancedCharacterFlowProps) {
  const [step, setStep] = useState(1)
  const [characterName, setCharacterName] = useState("")
  const [selectedClass, setSelectedClass] = useState<CharacterClass | null>("Sorcerer")
  const [selectedRace, setSelectedRace] = useState<CharacterRace | null>("Half-Elf")
  const statsInitialized = useRef(false)
  const [storyBackground, setStoryBackground] = useState<StoryBackgroundId>("everyfolk")
  const [storyHeart, setStoryHeart] = useState<StoryHeart>("balanced")
  const [selectedSpells, setSelectedSpells] = useState<string[]>([])
  const [stats, setStats] = useState({
    strength: 10,
    dexterity: 10,
    constitution: 10,
    intelligence: 10,
    wisdom: 10,
    charisma: 10,
  })
  const [pointsRemaining, setPointsRemaining] = useState(27)
  const [isCreating, setIsCreating] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const [isRollingStats, setIsRollingStats] = useState(false)

  const [gender, setGender] = useState<CharacterGender>("woman")
  const [pronouns, setPronouns] = useState<"she/her" | "he/him" | "they/them">("she/her")
  const [loveInterest, setLoveInterest] = useState<LoveInterestPreference>("anyone")
  const [hair, setHair] = useState("Auburn")
  const [eyes, setEyes] = useState("Green")
  const [skinTone, setSkinTone] = useState("Warm beige")
  const [palette, setPalette] = useState("Rose gold")
  const [style, setStyle] = useState("Simple and elegant")
  const [appliedHeroId, setAppliedHeroId] = useState<string | null>(null)
  const lastAppliedNameRef = useRef<string | null>(null)

  const isSpellcaster = Boolean(selectedClass && CLASS_INFO[selectedClass]?.isSpellcaster)
  const maxSpells = isSpellcaster ? SPELLS_REQUIRED_COUNT : 0

  const applyRecommendedSpells = useCallback((characterClass: CharacterClass) => {
    setSelectedSpells(recommendedSpellsForClass(characterClass))
  }, [])

  useEffect(() => {
    if (selectedClass && selectedSpells.length === 0 && CLASS_INFO[selectedClass]?.isSpellcaster) {
      applyRecommendedSpells(selectedClass)
    }
  }, [selectedClass, selectedSpells.length, applyRecommendedSpells])

  const rollStats = async () => {
    setIsRollingStats(true)
    try {
      const { scores } = await performAbilityScoreRolls()
      setStats({
        strength: scores[0],
        dexterity: scores[1],
        constitution: scores[2],
        intelligence: scores[3],
        wisdom: scores[4],
        charisma: scores[5],
      })
      setPointsRemaining(0)
    } catch (error) {
      console.error("Failed to roll stats:", error)
      toast.error("Could not roll stats — please try again")
    } finally {
      setIsRollingStats(false)
    }
  }

  useEffect(() => {
    if (step !== 2 || statsInitialized.current) return
    statsInitialized.current = true
    void rollStats()
  }, [step])

  const adjustStat = (stat: keyof typeof stats, change: number) => {
    const newValue = stats[stat] + change
    if (newValue < 8 || newValue > 15) return
    const cost = change > 0 ? 1 : -1
    if (pointsRemaining - cost < 0) return
    setStats({ ...stats, [stat]: newValue })
    setPointsRemaining(pointsRemaining - cost)
  }

  const toggleSpell = (spell: string) => {
    if (selectedSpells.includes(spell)) {
      setSelectedSpells(selectedSpells.filter((s) => s !== spell))
      return
    }
    if (selectedSpells.length >= maxSpells) return
    setSelectedSpells([...selectedSpells, spell])
  }

  const applyHeroArchetype = (hero: HeroArchetype) => {
    const bundle = heroAppearance(hero)
    setSelectedClass(hero.characterClass)
    setSelectedRace(bundle.race)
    setStoryBackground(hero.storyBackground)
    setStoryHeart(hero.storyHeart)
    setStats({ ...hero.stats })
    setPointsRemaining(0)
    statsInitialized.current = true
    setSelectedSpells([...hero.spells])
    setGender(hero.gender)
    setPronouns(hero.pronouns)
    setLoveInterest(hero.loveInterest)
    setHair(bundle.legacy.hair)
    setEyes(bundle.legacy.eyes)
    setSkinTone(bundle.legacy.skinTone)
    setPalette(bundle.legacy.palette)
    setStyle(bundle.legacy.style)
    setAppliedHeroId(hero.id)
    const trimmed = characterName.trim()
    if (!trimmed || trimmed === lastAppliedNameRef.current) {
      setCharacterName(hero.suggestedName)
    }
    lastAppliedNameRef.current = hero.suggestedName
    setStep(1)
  }

  const presentationFromGender =
    gender === "man" ? "masculine" : gender === "nonbinary" ? "androgynous" : "feminine"

  const previewAppearance = useMemo((): CharacterAppearance => {
    const hero = appliedHeroId ? heroArchetypeById(appliedHeroId) : undefined
    const bundle = hero ? heroAppearance(hero) : null
    const presetId = hero?.appearancePresetId ?? "enchantress"
    const base =
      bundle && selectedRace === bundle.race ? bundle.appearance : presetAppearance(presetId)
    return {
      ...base,
      lineage: lineageForCharacterRace(selectedRace ?? "Half-Elf"),
      presentation: presentationFromGender,
    }
  }, [appliedHeroId, presentationFromGender, selectedRace])

  const previewInput = useMemo(() => {
    const hero = appliedHeroId ? heroArchetypeById(appliedHeroId) : undefined
    const presetId = hero?.appearancePresetId ?? "enchantress"
    const legacy = presetLegacyLook(presetId)
    return {
      appearance: previewAppearance,
      hair: hair || legacy.hair,
      eyes: eyes || legacy.eyes,
      skinTone: skinTone || legacy.skinTone,
      archetypeId: presetId,
    }
  }, [appliedHeroId, previewAppearance, hair, eyes, skinTone])

  const effectiveStats = useMemo(
    () => effectiveAbilityScores(stats, selectedRace, selectedClass),
    [stats, selectedClass, selectedRace],
  )

  const canProceed = () => {
    switch (step) {
      case 1:
        return characterName.trim() !== "" && selectedRace !== null && selectedClass !== null
      case 2:
        return pointsRemaining === 0 && (!isSpellcaster || selectedSpells.length === maxSpells)
      case 3:
        return true
      default:
        return false
    }
  }

  const handleSubmit = async () => {
    if (!characterName.trim() || !selectedClass || !selectedRace) return

    const bg = getStoryBackground(storyBackground)
    const heart = getStoryHeart(storyHeart)
    const appliedHero = appliedHeroId ? heroArchetypeById(appliedHeroId) : undefined
    setSaveFailed(false)
    setIsCreating(true)
    try {
      const savedPlayer = await createCharacter({
        session_id: sessionId,
        character_name: characterName,
        character_class: selectedClass,
        character_race: selectedRace,
        background: bg.dbBackground as CharacterBackground,
        alignment: heart.label,
        spells: selectedSpells,
        character_meta: appliedHero
          ? {
              gender,
              pronouns,
              hair,
              eyes,
              skinTone,
              palette,
              style,
              archetypeTitle: appliedHero.title,
              archetypeId: appliedHero.appearancePresetId,
              loveInterest,
              storyBackground,
              storyHeart,
              hero: selectionForPreset(presetIdForArchetype(appliedHeroId ?? "enchantress")),
              appearance: previewAppearance,
            }
          : {
              gender,
              pronouns,
              hair,
              eyes,
              skinTone,
              palette,
              style: style || "Simple and elegant",
              archetypeTitle: "Custom hero",
              storyBackground,
              storyHeart,
              hero: selectionForPreset(presetIdForArchetype(appliedHeroId ?? "enchantress")),
              appearance: previewAppearance,
            },
        ...stats,
      })
      onComplete(savedPlayer)
    } catch (error) {
      console.error("Failed to create character:", error)
      setSaveFailed(true)
      setIsCreating(false)
    }
  }

  const continueLabel = () => {
    if (step === 2 && pointsRemaining > 0) return `Spend ${pointsRemaining} points first`
    if (step === 2 && isSpellcaster && selectedSpells.length < maxSpells) {
      return spellsPickStatus(selectedSpells.length, maxSpells)
    }
    return "Continue"
  }

  const reviewAside = selectedRace ? (
    <AncestryPortrait race={selectedRace} className="w-full" />
  ) : (
    <LivePortraitPreview input={previewInput} breathe={false} variant="bust" className="w-full" />
  )

  const footer = (
    <div className="flex w-full gap-2">
      <Button
        type="button"
        variant="outline"
        className="min-h-11 flex-1"
        disabled={isCreating}
        onClick={() => {
          if (step === 1) onBackToGuided()
          else setStep(step - 1)
        }}
      >
        Back
      </Button>
      {step < TOTAL_STEPS ? (
        <Button
          type="button"
          className="min-h-11 flex-1"
          disabled={!canProceed() || isCreating}
          onClick={() => setStep(step + 1)}
        >
          {continueLabel()}
          <ChevronRight className="ml-1 h-4 w-4" />
        </Button>
      ) : (
        <Button
          type="button"
          className="min-h-11 min-w-32 flex-1"
          disabled={isCreating || !canProceed()}
          onClick={() => void handleSubmit()}
        >
          {isCreating ? "Creating..." : saveFailed ? "Retry save" : "Begin Adventure"}
        </Button>
      )}
    </div>
  )

  return (
    <CreatorShell className="bg-gradient-to-b from-background to-muted/30" footer={footer}>
      <CreatorMain aside={step === 3 ? reviewAside : undefined}>
        <header className="mb-4 text-center">
          <div className="mb-3 flex items-center justify-center gap-2">
            <Sparkles className="h-7 w-7 text-primary sm:h-8 sm:w-8" />
            <h1 className="font-display text-[22px] font-medium leading-[1.2] text-primary sm:text-[26px]">Advanced hero builder</h1>
          </div>
          <p className="text-muted-foreground text-xs sm:text-sm">
            For experienced players — step {step} of {TOTAL_STEPS}
          </p>
          <Button type="button" variant="link" className="mt-1 min-h-11 text-xs" onClick={onBackToGuided}>
            ← Back to simple story setup
          </Button>
          {step === 1 ? (
            <div className="mt-3">
              <QuickArchetypePicker selectedId={appliedHeroId} disabled={isCreating} onSelect={applyHeroArchetype} />
            </div>
          ) : null}
          <div className="mt-3 flex justify-center gap-2">
            {[1, 2, 3].map((s) => (
              <div
                key={s}
                className={cn(
                  "h-2.5 w-2.5 rounded-full transition-colors",
                  s === step ? "bg-primary" : s < step ? "bg-primary/50" : "bg-muted-foreground/30",
                )}
              />
            ))}
          </div>
        </header>

        {step === 1 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Hero, lineage & story</CardTitle>
              <CardDescription>Name, race, class, and the hooks that shape your tale</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="advanced-character-name">Name</Label>
                <Input
                  id="advanced-character-name"
                  placeholder="Enter your character's name..."
                  value={characterName}
                  onChange={(e) => setCharacterName(e.target.value)}
                  className="min-h-11 text-base"
                  autoComplete="off"
                  enterKeyHint="done"
                />
              </div>

              <FormSection title="Choose your ancestry">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CHARACTER_RACES.map((race) => (
                    <AncestryRaceCard
                      key={race}
                      race={race}
                      description={RACE_INFO[race]?.description}
                      selected={selectedRace === race}
                      onSelect={() => setSelectedRace(race)}
                    />
                  ))}
                </div>
                {selectedRace && RACE_INFO[selectedRace] ? (
                  <div className="mt-3 animate-in fade-in rounded-xl bg-muted/50 p-3">
                    <h4 className="mb-2 text-sm font-semibold">{selectedRace} traits</h4>
                    <div className="mb-2">
                      <RaceAbilityBonusLine race={selectedRace} />
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {RACE_INFO[selectedRace].traits.map((trait) => (
                        <Badge key={trait} variant="secondary" className="text-xs">
                          {trait}
                        </Badge>
                      ))}
                      <Badge variant="outline" className="text-xs">
                        Speed: {RACE_INFO[selectedRace].speed}ft
                      </Badge>
                    </div>
                  </div>
                ) : null}
              </FormSection>

              <FormSection title="Choose your class">
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {CHARACTER_CLASSES.map((charClass) => (
                    <button
                      key={charClass}
                      type="button"
                      onClick={() => {
                        setSelectedClass(charClass)
                        if (CLASS_INFO[charClass]?.isSpellcaster) {
                          applyRecommendedSpells(charClass)
                        } else {
                          setSelectedSpells([])
                        }
                      }}
                      className={cn(
                        "min-h-11 rounded-xl border p-3 text-left transition-all",
                        selectedClass === charClass
                          ? "border-primary bg-primary/10 ring-2 ring-primary"
                          : "border-border hover:border-primary/50 hover:bg-muted/50",
                      )}
                    >
                      <div className="mb-0.5 flex items-center gap-1.5">
                        <span className="text-sm font-semibold">{charClass}</span>
                        {CLASS_INFO[charClass]?.isSpellcaster ? (
                          <Wand2 className="h-3 w-3 text-purple-500" aria-hidden />
                        ) : null}
                      </div>
                      <div className="line-clamp-2 text-[11px] text-muted-foreground">
                        {CLASS_INFO[charClass]?.description}
                      </div>
                    </button>
                  ))}
                </div>
                {selectedClass && CLASS_INFO[selectedClass] ? (
                  <div className="mt-3 animate-in fade-in rounded-xl bg-muted/50 p-3 text-sm">
                    <h4 className="mb-2 font-semibold">{selectedClass} details</h4>
                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <span className="text-muted-foreground">Hit die:</span> {CLASS_INFO[selectedClass].hitDie}
                      </div>
                      <div>
                        <span className="text-muted-foreground">Primary:</span> {CLASS_INFO[selectedClass].primaryStat}
                      </div>
                      <div className="col-span-2">
                        <span className="text-muted-foreground">Saving throws:</span>{" "}
                        {CLASS_INFO[selectedClass].savingThrows}
                      </div>
                    </div>
                    <div className="mt-2">
                      <div className="mb-1.5 text-xs text-muted-foreground">Starting equipment</div>
                      <div className="flex flex-wrap gap-1">
                        {STARTING_EQUIPMENT[selectedClass]?.map((item) => (
                          <Badge key={item} variant="outline" className="text-xs">
                            {item}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ) : null}
              </FormSection>

              <StoryPickSection title="Your past" subtitle="Skill bonus + narrator hook">
                {STORY_BACKGROUNDS.map((pick) => (
                  <StoryEffectCard
                    key={pick.id}
                    label={pick.label}
                    effect={pick.effect}
                    selected={storyBackground === pick.id}
                    onSelect={() => setStoryBackground(pick.id)}
                  />
                ))}
              </StoryPickSection>
              <StoryPickSection title="Your heart" subtitle="Shapes reactions and story choices">
                {STORY_HEARTS.map((pick) => (
                  <StoryEffectCard
                    key={pick.id}
                    label={pick.label}
                    effect={pick.effect}
                    selected={storyHeart === pick.id}
                    onSelect={() => setStoryHeart(pick.id)}
                  />
                ))}
              </StoryPickSection>
            </CardContent>
          </Card>
        )}

        {step === 2 && (
          <div className="space-y-4 animate-in fade-in slide-in-from-right duration-300">
            <Card>
              <CardHeader className="pb-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <CardTitle className="text-lg">Ability scores</CardTitle>
                    <CardDescription>
                      <DndTerm term="Ability scores">Ability scores</DndTerm> — points remaining: {pointsRemaining}
                    </CardDescription>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    className="min-h-11"
                    onClick={() => void rollStats()}
                    disabled={isRollingStats}
                  >
                    {isRollingStats ? (
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    ) : (
                      <Dice6 className="mr-2 h-4 w-4" />
                    )}
                    {isRollingStats ? "Rolling..." : "Roll stats"}
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {STAT_KEYS.map((stat) => {
                    const base = stats[stat]
                    const effective = effectiveStats[stat]
                    const bonus = bonusForStat(stat, selectedRace, selectedClass)
                    return (
                      <div key={stat} className="rounded-xl border bg-card p-3">
                        <Label className="mb-2 block text-center text-sm font-semibold capitalize">{stat}</Label>
                        <div className="flex items-center justify-center gap-2">
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 shrink-0 bg-transparent"
                            onClick={() => adjustStat(stat, -1)}
                            disabled={base <= 8}
                            aria-label={`Decrease ${stat}`}
                          >
                            −
                          </Button>
                          <div className="w-14 text-center">
                            <div className="text-2xl font-bold tabular-nums">{effective}</div>
                            {bonus > 0 ? (
                              <div className="text-[10px] text-primary" aria-label={`Includes +${bonus} from race and class`}>
                                {base}+{bonus}
                              </div>
                            ) : (
                              <div className="text-[10px] text-transparent" aria-hidden>
                                —
                              </div>
                            )}
                            <div className="text-xs text-muted-foreground">{formatModifier(effective)}</div>
                          </div>
                          <Button
                            type="button"
                            variant="outline"
                            size="icon"
                            className="h-11 w-11 shrink-0 bg-transparent"
                            onClick={() => adjustStat(stat, 1)}
                            disabled={base >= 15 || pointsRemaining <= 0}
                            aria-label={`Increase ${stat}`}
                          >
                            +
                          </Button>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </CardContent>
            </Card>

            {isSpellcaster && selectedClass ? (
              <Card>
                <CardHeader className="space-y-2 pb-3">
                  <CardTitle className="text-lg">Your spellbook</CardTitle>
                  <CardDescription>
                    We picked a solid starter set—swap any you like.{" "}
                    <span className={selectedSpells.length === maxSpells ? "text-primary" : "text-amber-600/90"}>
                      {spellsPickStatus(selectedSpells.length, maxSpells)}
                    </span>
                  </CardDescription>
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    className="min-h-11 w-fit"
                    onClick={() => applyRecommendedSpells(selectedClass)}
                  >
                    Recommended
                  </Button>
                </CardHeader>
                <CardContent>
                  <ScrollArea className="h-[min(360px,45dvh)] pr-2">
                    <div className="grid gap-2">
                      {[
                        ...(SPELLCASTER_SPELLS[selectedClass]?.cantrips ?? []),
                        ...(SPELLCASTER_SPELLS[selectedClass]?.level1 ?? []),
                      ].map((spell) => {
                        const selected = selectedSpells.includes(spell)
                        const atCap = !selected && selectedSpells.length >= maxSpells
                        return (
                          <SpellPickCard
                            key={spell}
                            name={spell}
                            info={getSpellPickInfo(spell, selectedClass)}
                            selected={selected}
                            disabled={atCap}
                            onToggle={() => toggleSpell(spell)}
                          />
                        )
                      })}
                    </div>
                  </ScrollArea>
                </CardContent>
              </Card>
            ) : null}
          </div>
        )}

        {step === 3 && (
          <div className="animate-in fade-in slide-in-from-right duration-300">
            <div className="mb-4 flex items-start gap-3 overflow-hidden">
              {selectedRace ? (
                <AncestryPortrait race={selectedRace} className="w-36 shrink-0 lg:hidden" />
              ) : (
                <LivePortraitPreview
                  input={previewInput}
                  breathe={false}
                  variant="bust"
                  className="w-52 shrink-0 lg:hidden"
                />
              )}
              <h2 className="min-w-0 flex-1 font-display text-lg font-semibold text-primary pt-1 lg:pt-0">
                Review
              </h2>
            </div>
            {saveFailed ? (
              <CreatorSaveErrorCard disabled={isCreating} onRetry={() => void handleSubmit()} className="mb-4" />
            ) : null}
            <Card>
              <CardHeader className="pb-3">
                <CardTitle className="text-lg">{characterName.trim() || "Your hero"}</CardTitle>
                <CardDescription>
                  {selectedRace} {selectedClass} · {getStoryBackground(storyBackground).label} ·{" "}
                  {getStoryHeart(storyHeart).label}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <ReviewRow label="Ability scores">
                  {STAT_KEYS.map((key) => {
                    const effective = effectiveStats[key]
                    return `${key.slice(0, 3).toUpperCase()} ${effective} (${formatModifier(effective)})`
                  }).join(" · ")}
                </ReviewRow>
                {isSpellcaster && selectedSpells.length > 0 ? (
                  <ReviewRow label="Spells">{selectedSpells.join(", ")}</ReviewRow>
                ) : null}
                {selectedClass && STARTING_EQUIPMENT[selectedClass] ? (
                  <ReviewRow label="Kit">{STARTING_EQUIPMENT[selectedClass].join(", ")}</ReviewRow>
                ) : null}
              </CardContent>
            </Card>
          </div>
        )}
      </CreatorMain>
    </CreatorShell>
  )
}

function FormSection({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="space-y-2">
      <Label className="text-base">{title}</Label>
      {children}
    </div>
  )
}

function StoryPickSection({
  title,
  subtitle,
  children,
}: {
  title: string
  subtitle?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-2">
      <div>
        <Label className="text-base">{title}</Label>
        {subtitle ? <p className="mt-0.5 text-[11px] text-muted-foreground">{subtitle}</p> : null}
      </div>
      <div className="grid gap-2">{children}</div>
    </div>
  )
}

function StoryEffectCard({
  label,
  effect,
  selected,
  onSelect,
}: {
  label: string
  effect: string
  selected: boolean
  onSelect: () => void
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        "min-h-11 w-full rounded-xl border p-3 text-left transition-colors",
        selected ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:border-primary/35",
      )}
    >
      <span className="block font-display text-sm text-primary">{label}</span>
      <span className="mt-1 block text-xs leading-snug text-muted-foreground">{effect}</span>
    </button>
  )
}

function ReviewRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div>
      <div className="text-xs font-medium text-muted-foreground">{label}</div>
      <div className="mt-0.5 leading-snug">{children}</div>
    </div>
  )
}