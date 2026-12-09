"use client"

import { useState, useRef, useMemo, useCallback, useEffect, type ReactNode } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  CHARACTER_CLASSES,
  CHARACTER_RACES,
  SPELLCASTER_SPELLS,
  type CharacterClass,
  type CharacterRace,
  type CharacterBackground,
  type CharacterAlignment,
} from "@/lib/types"
import { createCharacter } from "@/app/actions/character-actions"
import { performAbilityScoreRolls } from "@/app/actions/dice-actions"
import { Dice6, Sparkles, Wand2, ChevronRight, Check, Loader2, UserPlus, Info } from "lucide-react"
import { toast } from "sonner"
import {
  defaultPronounsForGender,
  type CharacterGender,
  type CharacterMeta,
  type LoveInterestPreference,
} from "@/lib/game/character-meta"
import {
  ARCHETYPE_DEFAULT_BACKGROUND,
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
import { CharacterPortraitPreview } from "@/components/character-portrait-preview"
import { CachedArtImage } from "@/components/art/cached-art-image"
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// Quick-Start preset heroes
// ---------------------------------------------------------------------------

interface QuickStartPreset {
  label: string
  character_class: CharacterClass
  character_race: CharacterRace
  background: CharacterBackground
  alignment: CharacterAlignment
  spells: string[]
  strength: number
  dexterity: number
  constitution: number
  intelligence: number
  wisdom: number
  charisma: number
  flavour: string // short description shown on the card
}

// All ability arrays are valid standard-array (15/14/13/12/10/8) distributions
// with scores assigned to best-fit stats for each class.
const QUICK_START_PRESETS: QuickStartPreset[] = [
  {
    label: "Lady Vesper",
    character_class: "Sorcerer",
    character_race: "Half-Elf",
    background: "Noble",
    alignment: "Chaotic Good",
    spells: ["Fire Bolt", "Prestidigitation", "Charm Person", "Shield"],
    strength: 8,
    dexterity: 12,
    constitution: 13,
    intelligence: 10,
    wisdom: 11,
    charisma: 15,
    flavour: "A court sorceress with a dangerous smile and magic that answers when her heart races.",
  },
  {
    label: "Elariel",
    character_class: "Wizard",
    character_race: "Elf",
    background: "Sage",
    alignment: "Chaotic Good",
    spells: ["Fire Bolt", "Mage Hand", "Magic Missile", "Shield"],
    strength: 8,
    dexterity: 14,
    constitution: 12,
    intelligence: 15,
    wisdom: 13,
    charisma: 10,
    flavour: "An elven archivist who reads fate in starlight—and in the eyes of strangers.",
  },
  {
    label: "Mira Swiftfoot",
    character_class: "Rogue",
    character_race: "Halfling",
    background: "Criminal",
    alignment: "Chaotic Neutral",
    spells: [],
    strength: 8,
    dexterity: 15,
    constitution: 13,
    intelligence: 12,
    wisdom: 10,
    charisma: 14,
    flavour: "A quick-witted rogue who trusts her instincts, her charm, and very little else.",
  },
  {
    label: "Ser Roland",
    character_class: "Fighter",
    character_race: "Human",
    background: "Soldier",
    alignment: "Lawful Good",
    spells: [],
    strength: 15,
    dexterity: 13,
    constitution: 14,
    intelligence: 8,
    wisdom: 12,
    charisma: 10,
    flavour: "A steadfast knight who keeps his vows—and notices who needs protecting.",
  },
  {
    label: "Brother Aldric",
    character_class: "Cleric",
    character_race: "Dwarf",
    background: "Acolyte",
    alignment: "Lawful Good",
    spells: ["Sacred Flame", "Guidance", "Cure Wounds", "Bless"],
    strength: 13,
    dexterity: 8,
    constitution: 14,
    intelligence: 10,
    wisdom: 15,
    charisma: 12,
    flavour: "A dwarven priest whose divine favour mends wounds and smites the wicked.",
  },
  {
    label: "Sylvara",
    character_class: "Ranger",
    character_race: "Half-Elf",
    background: "Outlander",
    alignment: "Neutral Good",
    spells: ["Hunter's Mark", "Cure Wounds"],
    strength: 12,
    dexterity: 15,
    constitution: 13,
    intelligence: 10,
    wisdom: 14,
    charisma: 8,
    flavour: "A half-elven hunter who reads the land and never misses her quarry.",
  },
]

interface StoryArchetype {
  id: string
  emoji: string
  title: string
  tagline: string
  preset: QuickStartPreset
}

const STORY_ARCHETYPES: StoryArchetype[] = [
  { id: "enchantress", emoji: "✨", title: "The Enchantress", tagline: "Magic and charm", preset: QUICK_START_PRESETS[0] },
  { id: "scholar", emoji: "📖", title: "The Scholar", tagline: "Secrets and starlight", preset: QUICK_START_PRESETS[1] },
  { id: "shadow", emoji: "🌙", title: "The Shadow", tagline: "Wit and nerve", preset: QUICK_START_PRESETS[2] },
  { id: "knight", emoji: "🛡️", title: "The Knight", tagline: "Honor and devotion", preset: QUICK_START_PRESETS[3] },
  { id: "wanderer", emoji: "🌿", title: "The Wanderer", tagline: "Wild hearts, open roads", preset: QUICK_START_PRESETS[5] },
  { id: "devoted", emoji: "💫", title: "The Devoted", tagline: "Faith and healing", preset: QUICK_START_PRESETS[4] },
]

const PRONOUN_OPTIONS = ["she/her", "he/him", "they/them"] as const
const GENDER_OPTIONS: { id: CharacterGender; label: string }[] = [
  { id: "woman", label: "Woman" },
  { id: "man", label: "Man" },
  { id: "nonbinary", label: "Nonbinary" },
]
const LOVE_INTEREST_OPTIONS: { id: LoveInterestPreference; label: string; hint: string }[] = [
  { id: "anyone", label: "Anyone", hint: "Open to whoever the story brings" },
  { id: "women", label: "Women", hint: "Romantic sparks with women" },
  { id: "men", label: "Men", hint: "Romantic sparks with men" },
]
const HAIR_OPTIONS = ["Raven black", "Golden", "Auburn", "Silver", "Chestnut"] as const
const EYE_OPTIONS = ["Green", "Amber", "Violet", "Storm grey", "Warm brown"] as const
const SKIN_OPTIONS = ["Porcelain", "Warm beige", "Golden", "Deep bronze", "Rich mahogany"] as const
const PALETTE_OPTIONS = ["Rose gold", "Midnight jewel", "Forest sage", "Sunset ember", "Moonlit silver"] as const
const STYLE_OPTIONS = ["Court gown", "Traveler's cloak", "Leather and lace", "Battle regalia", "Simple and elegant"] as const
const SKIN_COLORS: Record<(typeof SKIN_OPTIONS)[number], string> = {
  Porcelain: "#f3e0d0",
  "Warm beige": "#d4a574",
  Golden: "#c68642",
  "Deep bronze": "#8d5524",
  "Rich mahogany": "#3d2314",
}
const PALETTE_COLORS: Record<(typeof PALETTE_OPTIONS)[number], string> = {
  "Rose gold": "#e8b4b8",
  "Midnight jewel": "#4a3f6b",
  "Forest sage": "#5c7a62",
  "Sunset ember": "#c45c3e",
  "Moonlit silver": "#a8b4c4",
}

interface CharacterCreatorProps {
  sessionId: string
  onComplete: (characterName?: string) => void
}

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
    traits: ["+1 to all ability scores", "Extra language"],
    speed: 30,
  },
  Elf: {
    description: "Elves are a magical people of otherworldly grace.",
    traits: ["+2 Dexterity", "Darkvision", "Fey Ancestry", "Trance"],
    speed: 30,
  },
  Dwarf: {
    description: "Bold and hardy, dwarves are known as skilled warriors and craftsmen.",
    traits: ["+2 Constitution", "Darkvision", "Dwarven Resilience", "Stonecunning"],
    speed: 25,
  },
  Halfling: {
    description: "Small but brave, halflings are nimble and lucky.",
    traits: ["+2 Dexterity", "Lucky", "Brave", "Halfling Nimbleness"],
    speed: 25,
  },
  Dragonborn: {
    description: "Born of dragons, they walk proudly through a world that greets them with fear.",
    traits: ["+2 Strength, +1 Charisma", "Breath Weapon", "Damage Resistance"],
    speed: 30,
  },
  Tiefling: {
    description: "Tieflings are derived from human bloodlines touched by the lower planes.",
    traits: ["+2 Charisma, +1 Intelligence", "Darkvision", "Hellish Resistance", "Infernal Legacy"],
    speed: 30,
  },
  "Half-Elf": {
    description: "Half-elves combine the best qualities of their elf and human parents.",
    traits: ["+2 Charisma, +1 to two others", "Darkvision", "Fey Ancestry", "Skill Versatility"],
    speed: 30,
  },
  "Half-Orc": {
    description: "Half-orcs combine the best qualities of humans and orcs.",
    traits: ["+2 Strength, +1 Constitution", "Darkvision", "Relentless Endurance", "Savage Attacks"],
    speed: 30,
  },
  Gnome: {
    description: "Gnomes are small, curious, and inventive.",
    traits: ["+2 Intelligence", "Darkvision", "Gnome Cunning"],
    speed: 25,
  },
  Goliath: {
    description: "Goliaths are massive humanoids who live in the highest mountains.",
    traits: ["+2 Strength, +1 Constitution", "Natural Athlete", "Stone's Endurance", "Powerful Build"],
    speed: 30,
  },
  Aasimar: {
    description: "Aasimar bear celestial blood in their veins.",
    traits: ["+2 Charisma", "Darkvision", "Celestial Resistance", "Healing Hands"],
    speed: 30,
  },
  Tabaxi: {
    description: "Tabaxi are feline humanoids with a love for exploration.",
    traits: ["+2 Dexterity, +1 Charisma", "Darkvision", "Feline Agility", "Cat's Claws"],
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

type CreatorMode = "guided" | "manual"

export function CharacterCreator({ sessionId, onComplete }: CharacterCreatorProps) {
  const [mode, setMode] = useState<CreatorMode>("guided")
  const [guidedStep, setGuidedStep] = useState<"archetype" | "personalize">("archetype")
  const [selectedArchetype, setSelectedArchetype] = useState<StoryArchetype | null>(null)
  const [gender, setGender] = useState<CharacterGender>("woman")
  const pronounsTouched = useRef(false)
  const [pronouns, setPronouns] = useState<(typeof PRONOUN_OPTIONS)[number]>("she/her")
  const [loveInterest, setLoveInterest] = useState<LoveInterestPreference>("anyone")
  const [hair, setHair] = useState<(typeof HAIR_OPTIONS)[number]>("Auburn")
  const [eyes, setEyes] = useState<(typeof EYE_OPTIONS)[number]>("Green")
  const [skinTone, setSkinTone] = useState<(typeof SKIN_OPTIONS)[number]>("Warm beige")
  const [palette, setPalette] = useState<(typeof PALETTE_OPTIONS)[number]>("Rose gold")
  const [style, setStyle] = useState<(typeof STYLE_OPTIONS)[number]>("Court gown")
  const [portraitUrl, setPortraitUrl] = useState<string | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [isRollingStats, setIsRollingStats] = useState(false)

  // Manual creation state
  const [step, setStep] = useState(1)
  const [characterName, setCharacterName] = useState(() => {
    // Prefill from lobby "Your Name" if available; user can still change it
    if (typeof window !== "undefined") {
      return localStorage.getItem("eldoria_player_name") ?? ""
    }
    return ""
  })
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

  const isSpellcaster = selectedClass && CLASS_INFO[selectedClass]?.isSpellcaster
  const maxSpells = isSpellcaster ? SPELLS_REQUIRED_COUNT : 0

  const applyRecommendedSpells = useCallback((characterClass: CharacterClass) => {
    setSelectedSpells(recommendedSpellsForClass(characterClass))
  }, [])

  useEffect(() => {
    if (mode !== "manual") return
    if (selectedClass && selectedSpells.length === 0 && CLASS_INFO[selectedClass]?.isSpellcaster) {
      applyRecommendedSpells(selectedClass)
    }
  }, [mode, selectedClass, selectedSpells.length, applyRecommendedSpells])

  useEffect(() => {
    if (mode !== "manual" || step !== 5 || statsInitialized.current) return
    statsInitialized.current = true
    void rollStats()
  }, [mode, step])

  const pickGender = useCallback((next: CharacterGender) => {
    setGender(next)
    if (!pronounsTouched.current) {
      setPronouns(defaultPronounsForGender(next) as (typeof PRONOUN_OPTIONS)[number])
    }
  }, [])

  const portraitLook = useMemo(
    () => ({
      gender,
      name: characterName.trim() || undefined,
      archetypeTitle: selectedArchetype?.title,
      characterClass: selectedArchetype?.preset.character_class,
      characterRace: selectedArchetype?.preset.character_race,
      hair,
      eyes,
      skinTone,
      style,
      palette,
    }),
    [gender, characterName, selectedArchetype, hair, eyes, skinTone, style, palette],
  )

  // Apply a Quick-Start preset directly — no wizard steps needed
  const submitArchetype = async (archetype: StoryArchetype, name: string, meta: CharacterMeta) => {
    const preset = archetype.preset
    setIsCreating(true)
    try {
      await createCharacter({
        session_id: sessionId,
        character_name: name.trim() || preset.label,
        character_class: preset.character_class,
        character_race: preset.character_race,
        background: getStoryBackground(meta.storyBackground ?? storyBackground).dbBackground as CharacterBackground,
        alignment: getStoryHeart(meta.storyHeart ?? storyHeart).label,
        spells: preset.spells,
        strength: preset.strength,
        dexterity: preset.dexterity,
        constitution: preset.constitution,
        intelligence: preset.intelligence,
        wisdom: preset.wisdom,
        charisma: preset.charisma,
        character_meta: meta,
      })
      onComplete(name.trim() || preset.label)
    } catch (error) {
      console.error("Failed to create character:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create heroine — please try again")
      setIsCreating(false)
    }
  }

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

  const handleSubmit = async () => {
    if (!characterName.trim() || !selectedClass || !selectedRace) return

    const bg = getStoryBackground(storyBackground)
    const heart = getStoryHeart(storyHeart)
    setIsCreating(true)
    try {
      await createCharacter({
        session_id: sessionId,
        character_name: characterName,
        character_class: selectedClass,
        character_race: selectedRace,
        background: bg.dbBackground as CharacterBackground,
        alignment: heart.label,
        spells: selectedSpells,
        character_meta: {
          gender: "woman",
          pronouns: "she/her",
          hair: "Auburn",
          eyes: "Green",
          style: "Simple and elegant",
          archetypeTitle: "Custom hero",
          storyBackground,
          storyHeart,
        },
        ...stats,
      })
      onComplete(characterName)
    } catch (error) {
      console.error("Failed to create character:", error)
      toast.error(error instanceof Error ? error.message : "Failed to create character — please try again")
      setIsCreating(false)
    }
  }

  const getModifier = (stat: number) => {
    const mod = Math.floor((stat - 10) / 2)
    return mod >= 0 ? `+${mod}` : `${mod}`
  }

  const canProceed = () => {
    switch (step) {
      case 1:
        return characterName.trim() !== ""
      case 2:
        return selectedRace !== null
      case 3:
        return selectedClass !== null
      case 4:
        return true
      case 5:
        return pointsRemaining === 0
      case 6:
        return !isSpellcaster || selectedSpells.length === maxSpells
      default:
        return false
    }
  }

  // -------------------------------------------------------------------------
  // Guided creation (default): archetype → name / look → play
  // -------------------------------------------------------------------------
  if (mode === "guided") {
    const finishPersonalize = () => {
      if (!selectedArchetype || !characterName.trim()) return
      void submitArchetype(selectedArchetype, characterName, {
        gender,
        pronouns,
        hair,
        eyes,
        skinTone,
        palette,
        style,
        archetypeTitle: selectedArchetype.title,
        archetypeId: selectedArchetype.id,
        portraitUrl: portraitUrl ?? undefined,
        loveInterest,
        storyBackground,
        storyHeart,
      })
    }

    return (
      <TooltipProvider delayDuration={200}>
        <div className="min-h-dvh bg-gradient-to-b from-background to-muted/20 py-5 sm:py-8 overflow-x-hidden">
          <div className="px-4 mx-auto max-w-lg w-full pb-8 space-y-5">
            <header className="text-center mb-1 safe-area-top px-1">
              <div className="story-creator-step mb-4" aria-hidden>
                <span className="story-creator-step-dot" data-active={guidedStep === "archetype" ? "true" : "false"} />
                <span className="story-creator-step-dot" data-active={guidedStep === "personalize" ? "true" : "false"} />
              </div>
              <Sparkles className="w-7 h-7 text-primary mx-auto mb-2" />
              <h1 className="text-2xl font-display font-semibold text-primary tracking-wide">
                {guidedStep === "archetype" ? "Choose your story" : "Shape your hero"}
              </h1>
              <p className="text-[15px] text-muted-foreground mt-2 font-sans italic leading-relaxed">
                {guidedStep === "archetype"
                  ? "No rulebooks—pick the archetype that feels like you."
                  : "The realm will describe you this way in art and narration."}
              </p>
            </header>

            {guidedStep === "archetype" ? (
              <div className="grid gap-3">
                {STORY_ARCHETYPES.map((archetype) => (
                  <button
                    key={archetype.id}
                    type="button"
                    onClick={() => {
                      setSelectedArchetype(archetype)
                      setStoryBackground(ARCHETYPE_DEFAULT_BACKGROUND[archetype.id] ?? "everyfolk")
                      setStoryHeart("balanced")
                      setGuidedStep("personalize")
                    }}
                    className="touch-target motion-card-flip min-h-[3.25rem] p-4 rounded-2xl border border-primary/25 active:border-primary/50 active:bg-primary/[0.08] md:hover:border-primary/45 md:hover:bg-primary/[0.06] text-left flex gap-3 items-start active:scale-[0.99] transition-all touch-manipulation"
                  >
                    <div className="shrink-0 h-14 w-14 rounded-xl overflow-hidden border border-primary/25 relative">
                      <CachedArtImage
                        assetKey={`archetype.${archetype.id}`}
                        alt={archetype.title}
                        fill
                        className="object-cover"
                      />
                    </div>
                    <span className="text-3xl leading-none absolute opacity-0 pointer-events-none" aria-hidden>
                      {archetype.emoji}
                    </span>
                    <span>
                      <span className="font-display text-base text-primary block">{archetype.title}</span>
                      <span className="text-[15px] text-muted-foreground font-sans italic">{archetype.tagline}</span>
                    </span>
                  </button>
                ))}
                <details className="pt-2">
                  <summary className="text-sm text-muted-foreground cursor-pointer text-center list-none">
                    Advanced: choose class, stats, and spells yourself
                  </summary>
                  <div className="pt-3 text-center">
                    <Button type="button" variant="outline" size="sm" className="min-h-10" onClick={() => setMode("manual")}>
                      Open advanced builder
                    </Button>
                  </div>
                </details>
              </div>
            ) : (
              <Card className="border-primary/20 overflow-hidden">
                <CardHeader className="pb-2">
                  <CardTitle className="text-lg font-display text-primary">
                    {selectedArchetype?.emoji} {selectedArchetype?.title}
                  </CardTitle>
                  <CardDescription className="font-sans italic">{selectedArchetype?.tagline}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <CharacterPortraitPreview look={portraitLook} onPortraitUrl={setPortraitUrl} />

                  <div className="space-y-2">
                    <Label htmlFor="hero-name">Your name in the story</Label>
                    <Input
                      id="hero-name"
                      value={characterName}
                      onChange={(e) => setCharacterName(e.target.value)}
                      placeholder="Your character's name"
                      className="min-h-12 h-12 text-base"
                      autoComplete="name"
                    />
                  </div>

                  <CreatorGenderGroup value={gender} onChange={pickGender} />

                  <CreatorChipGroup
                    label="Pronouns"
                    hint="Filled from gender—you can change anytime"
                    options={PRONOUN_OPTIONS}
                    value={pronouns}
                    onChange={(value) => {
                      pronounsTouched.current = true
                      setPronouns(value)
                    }}
                  />

                  <CreatorChipGroup
                    label="Love interest vibe (optional)"
                    hint="Romance & mature mode respect this—it is never required"
                    options={LOVE_INTEREST_OPTIONS.map((o) => o.label)}
                    value={LOVE_INTEREST_OPTIONS.find((o) => o.id === loveInterest)?.label ?? "Anyone"}
                    onChange={(label) => {
                      const found = LOVE_INTEREST_OPTIONS.find((o) => o.label === label)
                      if (found) setLoveInterest(found.id)
                    }}
                  />

                  <CreatorSwatchGroup label="Skin tone" options={SKIN_OPTIONS} colors={SKIN_COLORS} value={skinTone} onChange={setSkinTone} />
                  <CreatorChipGroup label="Hair" options={HAIR_OPTIONS} value={hair} onChange={setHair} />
                  <CreatorChipGroup label="Eyes" options={EYE_OPTIONS} value={eyes} onChange={setEyes} />
                  <CreatorSwatchGroup label="Color palette" options={PALETTE_OPTIONS} colors={PALETTE_COLORS} value={palette} onChange={setPalette} />
                  <CreatorChipGroup label="Outfit style" options={STYLE_OPTIONS} value={style} onChange={setStyle} />

                  <StoryPickSection
                    title="Your past"
                    subtitle="A real bonus in play and a hook for the narrator"
                  >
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

                  <StoryPickSection title="Your heart" subtitle="How the world reacts—and which choices we suggest">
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

                  <p className="text-xs text-muted-foreground leading-relaxed flex gap-1.5 items-start">
                    <Tooltip>
                      <TooltipTrigger asChild>
                        <button type="button" className="shrink-0 mt-0.5 text-primary" aria-label="About story moments">
                          <Info className="size-3.5" />
                        </button>
                      </TooltipTrigger>
                      <TooltipContent className="max-w-[240px] text-xs leading-relaxed">
                        When the story asks for a dice moment, tap the prompt—we roll for you and explain what happened in plain language.
                      </TooltipContent>
                    </Tooltip>
                    Strength, spells, and other rules are handled quietly in the background—you only need your name and look.
                  </p>

                  <div className="flex flex-col sm:flex-row gap-2 pt-1">
                    <Button
                      type="button"
                      variant="outline"
                      className="min-h-11 flex-1"
                      onClick={() => setGuidedStep("archetype")}
                      disabled={isCreating}
                    >
                      Back
                    </Button>
                    <Button
                      type="button"
                      className="min-h-11 flex-1 font-display"
                      disabled={isCreating || !characterName.trim()}
                      onClick={finishPersonalize}
                    >
                      {isCreating ? (
                        <>
                          <Loader2 className="size-4 mr-2 animate-spin" />
                          Opening the first chapter…
                        </>
                      ) : (
                        "Begin the story"
                      )}
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </div>
        </div>
      </TooltipProvider>
    )
  }

  // -------------------------------------------------------------------------
  // Mode: manual multi-step creation (existing flow)
  // -------------------------------------------------------------------------
  return (
    <div className="min-h-dvh bg-gradient-to-b from-background to-muted/30 py-6 sm:py-8 overflow-x-hidden">
      <div className="container px-4 mx-auto max-w-4xl">
        {/* Header */}
        <div className="mb-6 sm:mb-8 text-center">
          <div className="flex justify-center items-center gap-3 mb-4">
            <Sparkles className="w-8 h-8 sm:w-10 sm:h-10 text-primary" />
            <h1 className="text-2xl sm:text-3xl font-display font-semibold text-primary">Advanced heroine builder</h1>
          </div>
          <p className="text-muted-foreground text-sm">
            For experienced players — step {step} of {isSpellcaster ? 6 : 5}
          </p>
          <Button type="button" variant="link" className="mt-2 text-xs" onClick={() => { setMode("guided"); setGuidedStep("archetype") }}>
            ← Back to simple story setup
          </Button>

          {/* Progress Steps */}
          <div className="flex justify-center gap-2 mt-4">
            {[1, 2, 3, 4, 5, ...(isSpellcaster ? [6] : [])].map((s) => (
              <div
                key={s}
                className={`w-3 h-3 rounded-full transition-colors ${
                  s === step ? "bg-primary" : s < step ? "bg-primary/50" : "bg-muted-foreground/30"
                }`}
              />
            ))}
          </div>
        </div>

        {/* Step 1: Name */}
        {step === 1 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>What is your name, adventurer?</CardTitle>
              <CardDescription>Choose a name that will echo through the ages</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <Label htmlFor="character-name" className="sr-only">Character name</Label>
              <Input
                id="character-name"
                placeholder="Enter your character's name..."
                value={characterName}
                onChange={(e) => setCharacterName(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && characterName.trim() && setStep(2)}
                className="text-lg h-12"
                autoFocus
                autoComplete="off"
              />
            </CardContent>
          </Card>
        )}

        {/* Step 2: Race */}
        {step === 2 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Choose your ancestry</CardTitle>
              <CardDescription>
                <DndTerm term="Ability scores">Ability scores</DndTerm> get small bonuses from your lineage
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
                {CHARACTER_RACES.map((race) => (
                  <button
                    key={race}
                    onClick={() => setSelectedRace(race)}
                    className={`p-4 min-h-[56px] rounded-lg border text-left transition-all ${
                      selectedRace === race
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <div className="font-semibold mb-1">{race}</div>
                    <div className="text-xs text-muted-foreground line-clamp-2">{RACE_INFO[race]?.description}</div>
                  </button>
                ))}
              </div>

              {selectedRace && RACE_INFO[selectedRace] && (
                <div className="mt-4 p-4 rounded-lg bg-muted/50 animate-in fade-in">
                  <h4 className="font-semibold mb-2">{selectedRace} Traits</h4>
                  <div className="flex flex-wrap gap-2">
                    {RACE_INFO[selectedRace].traits.map((trait) => (
                      <Badge key={trait} variant="secondary">
                        {trait}
                      </Badge>
                    ))}
                    <Badge variant="outline">Speed: {RACE_INFO[selectedRace].speed}ft</Badge>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {/* Step 3: Class */}
        {step === 3 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Choose your class</CardTitle>
              <CardDescription>
                How you fight—and whether you&apos;re a <DndTerm term="Spellcaster">spellcaster</DndTerm>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-3 grid-cols-2 md:grid-cols-3">
                {CHARACTER_CLASSES.map((charClass) => (
                  <button
                    key={charClass}
                    onClick={() => {
                      setSelectedClass(charClass)
                      if (CLASS_INFO[charClass]?.isSpellcaster) {
                        applyRecommendedSpells(charClass)
                      } else {
                        setSelectedSpells([])
                      }
                    }}
                    className={`p-4 min-h-[56px] rounded-lg border text-left transition-all ${
                      selectedClass === charClass
                        ? "border-primary bg-primary/10 ring-2 ring-primary"
                        : "border-border hover:border-primary/50 hover:bg-muted/50"
                    }`}
                  >
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-semibold">{charClass}</span>
                      {CLASS_INFO[charClass]?.isSpellcaster && <Wand2 className="w-3 h-3 text-purple-500" />}
                    </div>
                    <div className="text-xs text-muted-foreground line-clamp-2">
                      {CLASS_INFO[charClass]?.description}
                    </div>
                  </button>
                ))}
              </div>

              {selectedClass && CLASS_INFO[selectedClass] && (
                <div className="mt-4 p-4 rounded-lg bg-muted/50 animate-in fade-in">
                  <h4 className="font-semibold mb-2">{selectedClass} Details</h4>
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div>
                      <span className="text-muted-foreground">Hit Die:</span> {CLASS_INFO[selectedClass].hitDie}
                    </div>
                    <div>
                      <span className="text-muted-foreground">Primary:</span> {CLASS_INFO[selectedClass].primaryStat}
                    </div>
                    <div className="col-span-2">
                      <span className="text-muted-foreground">Saving Throws:</span>{" "}
                      {CLASS_INFO[selectedClass].savingThrows}
                    </div>
                  </div>
                  <div className="mt-3">
                    <div className="text-sm text-muted-foreground mb-2">Starting Equipment:</div>
                    <div className="flex flex-wrap gap-1">
                      {STARTING_EQUIPMENT[selectedClass]?.map((item) => (
                        <Badge key={item} variant="outline" className="text-xs">
                          {item}
                        </Badge>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        )}

        {step === 4 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <CardTitle>Past & heart</CardTitle>
              <CardDescription>Each pick changes dice and how NPCs treat you</CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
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

        {/* Step 5: Ability Scores */}
        {step === 5 && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader>
              <div className="flex justify-between items-center">
                <div>
                  <CardTitle>Ability Scores</CardTitle>
                  <CardDescription>Points remaining: {pointsRemaining}</CardDescription>
                </div>
                <Button variant="outline" onClick={rollStats} size="sm" disabled={isRollingStats}>
                  {isRollingStats ? (
                    <Loader2 className="mr-2 w-4 h-4 animate-spin" />
                  ) : (
                    <Dice6 className="mr-2 w-4 h-4" />
                  )}
                  {isRollingStats ? "Rolling..." : "Roll Stats"}
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 grid-cols-2 md:grid-cols-3">
                {Object.entries(stats).map(([stat, value]) => (
                  <div key={stat} className="p-4 rounded-lg border bg-card">
                    <Label className="font-semibold capitalize text-center block mb-2">{stat}</Label>
                    <div className="flex justify-center items-center gap-3">
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 bg-transparent"
                        onClick={() => adjustStat(stat as keyof typeof stats, -1)}
                        disabled={value <= 8}
                      >
                        -
                      </Button>
                      <div className="text-center w-12">
                        <div className="text-2xl font-bold">{value}</div>
                        <div className="text-xs text-muted-foreground">{getModifier(value)}</div>
                      </div>
                      <Button
                        variant="outline"
                        size="icon"
                        className="h-8 w-8 bg-transparent"
                        onClick={() => adjustStat(stat as keyof typeof stats, 1)}
                        disabled={value >= 15 || pointsRemaining <= 0}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        )}

        {/* Step 6: Spells (for spellcasters) */}
        {step === 6 && isSpellcaster && selectedClass && (
          <Card className="animate-in fade-in slide-in-from-right duration-300">
            <CardHeader className="space-y-2">
              <CardTitle>Your spellbook</CardTitle>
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
                className="w-fit"
                onClick={() => applyRecommendedSpells(selectedClass)}
              >
                Recommended
              </Button>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[min(420px,55vh)] pr-2">
                <div className="grid gap-2">
                  {[...(SPELLCASTER_SPELLS[selectedClass]?.cantrips ?? []), ...(SPELLCASTER_SPELLS[selectedClass]?.level1 ?? [])].map(
                    (spell) => {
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
                    },
                  )}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>
        )}

        {/* Navigation */}
        <div className="flex justify-between mt-6">
          <Button
            variant="outline"
            onClick={() => {
              if (step === 1) {
                setMode("guided")
                setGuidedStep("archetype")
              } else {
                setStep(step - 1)
              }
            }}
          >
            Back
          </Button>

          {step < (isSpellcaster ? 6 : 5) ? (
            <Button onClick={() => setStep(step + 1)} disabled={!canProceed()}>
              {step === 6 && isSpellcaster && selectedSpells.length < maxSpells
                ? spellsPickStatus(selectedSpells.length, maxSpells)
                : step === 5 && pointsRemaining > 0
                  ? `Spend ${pointsRemaining} points first`
                  : "Continue"}
              <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
          ) : (
            <Button onClick={handleSubmit} disabled={isCreating || !canProceed()} className="min-w-32">
              {isCreating ? "Creating..." : "Begin Adventure"}
            </Button>
          )}
        </div>
      </div>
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
        {subtitle ? <p className="text-[11px] text-muted-foreground mt-0.5">{subtitle}</p> : null}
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
        "w-full text-left rounded-xl border p-3 transition-colors",
        selected ? "border-primary bg-primary/10 shadow-sm" : "border-border hover:border-primary/35",
      )}
    >
      <span className="font-display text-sm text-primary block">{label}</span>
      <span className="text-xs text-muted-foreground leading-snug mt-1 block">{effect}</span>
    </button>
  )
}

function CreatorGenderGroup({
  value,
  onChange,
}: {
  value: CharacterGender
  onChange: (next: CharacterGender) => void
}) {
  return (
    <div className="space-y-2">
      <Label>Gender</Label>
      <div className="grid grid-cols-3 gap-2">
        {GENDER_OPTIONS.map((option) => (
          <button
            key={option.id}
            type="button"
            onClick={() => onChange(option.id)}
            className={cn(
              "min-h-11 rounded-xl text-sm border font-display transition-colors",
              value === option.id
                ? "border-primary bg-primary/15 text-primary shadow-sm"
                : "border-border text-muted-foreground hover:border-primary/40",
            )}
          >
            {option.label}
          </button>
        ))}
      </div>
    </div>
  )
}

function CreatorChipGroup<T extends string>({
  label,
  hint,
  options,
  value,
  onChange,
}: {
  label: string
  hint?: string
  options: readonly T[]
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="space-y-2">
      <div>
        <Label>{label}</Label>
        {hint ? <p className="text-[11px] text-muted-foreground mt-0.5">{hint}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={cn(
              "min-h-10 px-3 rounded-full text-sm border transition-colors",
              value === option
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40",
            )}
          >
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}

function CreatorSwatchGroup<T extends string>({
  label,
  options,
  colors,
  value,
  onChange,
}: {
  label: string
  options: readonly T[]
  colors: Record<T, string>
  value: T
  onChange: (next: T) => void
}) {
  return (
    <div className="space-y-2">
      <Label>{label}</Label>
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option}
            type="button"
            onClick={() => onChange(option)}
            className={cn(
              "min-h-10 pl-2 pr-3 rounded-full text-sm border flex items-center gap-2 transition-colors",
              value === option
                ? "border-primary bg-primary/15 text-primary"
                : "border-border text-muted-foreground hover:border-primary/40",
            )}
          >
            <span
              className="size-5 rounded-full border border-black/10 shrink-0"
              style={{ backgroundColor: colors[option] }}
              aria-hidden
            />
            {option}
          </button>
        ))}
      </div>
    </div>
  )
}
