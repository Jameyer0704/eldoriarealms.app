"use client"

import { useState, useCallback } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
import { Switch } from "@/components/ui/switch"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Separator } from "@/components/ui/separator"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Sparkles,
  Swords,
  Shield,
  Heart,
  Map,
  Dice6,
  MessageSquare,
  Wand2,
  ChevronRight,
  ChevronLeft,
  Info,
  Zap,
  BookOpen,
  Volume2,
  Image as ImageIcon,
  AlertTriangle,
} from "lucide-react"
import { createGameSession, joinGameSession } from "@/app/actions/game-actions"
import { getAdultStatus } from "@/app/actions/auth-actions"
import { adultGateToLegacy } from "@/lib/auth/adult-status"
import { AgeVerificationModal } from "@/components/game/age-verification-modal"
import { contentModeErrorMessage, matureRequirementMessage } from "@/lib/ai/content-mode"
import { cn } from "@/lib/utils"
import { toast } from "sonner"

interface OnboardingProps {
  onComplete: () => void
  onSkip?: () => void
}

// Predefined quickstart characters for instant play
const QUICKSTART_CHARACTERS = [
  {
    name: "Thorin Ironforge",
    class: "Fighter",
    race: "Dwarf",
    description: "A stalwart warrior skilled with axe and shield. High defense and reliable damage.",
    icon: Shield,
    color: "text-amber-500",
    stats: { str: 16, dex: 12, con: 16, int: 10, wis: 12, cha: 8 },
  },
  {
    name: "Lyra Shadowmend",
    class: "Rogue",
    race: "Elf",
    description: "A cunning thief who strikes from the shadows. High damage, stealth, and agility.",
    icon: Swords,
    color: "text-purple-500",
    stats: { str: 10, dex: 18, con: 12, int: 14, wis: 12, cha: 10 },
  },
  {
    name: "Aldric the Wise",
    class: "Wizard",
    race: "Human",
    description: "A learned mage commanding arcane forces. Powerful spells but fragile in combat.",
    icon: Wand2,
    color: "text-blue-500",
    stats: { str: 8, dex: 14, con: 12, int: 18, wis: 14, cha: 10 },
  },
  {
    name: "Seraphina Dawnbringer",
    class: "Cleric",
    race: "Human",
    description: "A holy healer blessed by the gods. Healing magic and divine protection.",
    icon: Heart,
    color: "text-rose-500",
    stats: { str: 14, dex: 10, con: 14, int: 10, wis: 18, cha: 12 },
  },
]

// Tutorial slides explaining the game
const TUTORIAL_SLIDES = [
  {
    title: "Welcome to Eldoria",
    icon: Sparkles,
    content: `Eldoria: Living Realms is an AI-powered tabletop RPG inspired by Dungeons & Dragons 5th Edition.

**You are the hero.** An intelligent AI Dungeon Master guides your adventure, responding to your every action with dynamic storytelling, combat encounters, and meaningful choices.

Every playthrough is unique. Your decisions shape the world, affect NPCs, and determine your fate.`,
  },
  {
    title: "How to Play",
    icon: MessageSquare,
    content: `Playing is simple — just type what you want to do!

**Examples of actions you can take:**
- "I search the room for hidden doors"
- "I attack the goblin with my sword"
- "I try to persuade the merchant for a better price"
- "I cast Fireball at the group of enemies"

The AI Dungeon Master will describe what happens and may ask you to roll dice for skill checks or combat.`,
  },
  {
    title: "Dice Rolls",
    icon: Dice6,
    content: `Like real D&D, dice determine success or failure.

**When the DM asks for a roll:**
1. Click the dice button or type "roll"
2. The game automatically adds your character's bonuses
3. Results are compared against a Difficulty Class (DC)

**Common rolls:**
- **d20 + modifier** for attacks and skill checks
- **Damage dice** (d6, d8, etc.) when you hit
- **Saving throws** to resist effects`,
  },
  {
    title: "Your Character",
    icon: Shield,
    content: `Your character has six core abilities:

**Strength** — Melee attacks, carrying capacity, athletics
**Dexterity** — Ranged attacks, dodging, stealth, acrobatics  
**Constitution** — Hit points, endurance, resisting poison
**Intelligence** — Arcana, history, investigation, wizard spells
**Wisdom** — Perception, insight, survival, cleric/druid spells
**Charisma** — Persuasion, deception, intimidation, bard spells

Higher scores = bigger bonuses on related checks.`,
  },
  {
    title: "Combat Basics",
    icon: Swords,
    content: `Combat is turn-based and cinematic.

**On your turn, you can:**
- **Attack** — Roll d20 + modifier vs enemy Armor Class (AC)
- **Cast a spell** — If you're a spellcaster
- **Dodge** — Enemies have disadvantage attacking you
- **Disengage** — Move without triggering attacks
- **Use an item** — Potions, scrolls, etc.

**Hit Points (HP)** — When you reach 0, you fall unconscious. Three failed death saves = permanent death!`,
  },
  {
    title: "Exploration & Quests",
    icon: Map,
    content: `The world of Eldoria is yours to explore.

**Key locations include:**
- **Rivervale** — A peaceful starting village
- **Shadowfen Marsh** — Dangerous swamps with hidden treasures
- **Ironhold Mountains** — Dwarven mines and ancient ruins
- **The Whispering Woods** — Enchanted forests full of fey

Complete quests to earn gold, XP, and legendary items. Your choices have consequences — help a village, and they'll remember; betray them, and you'll make enemies.`,
  },
  {
    title: "AI Features",
    icon: Sparkles,
    content: `Eldoria uses cutting-edge AI to enhance your experience:

**AI Dungeon Master** — Responds intelligently to any action
**Scene Images** — AI-generated artwork of key moments
**Voice Narration** — Listen to the story with text-to-speech
**Dynamic World** — NPCs remember you, quests adapt to choices

You can enable "Mature Mode" in settings for an explicit romance. It is off unless you turn it on, asks you to confirm you are 21 or older, and keeps every character a consenting adult.`,
  },
]

export function Onboarding({ onComplete, onSkip }: OnboardingProps) {
  const router = useRouter()
  const [step, setStep] = useState<"welcome" | "tutorial" | "quickstart" | "custom">("welcome")
  const [tutorialSlide, setTutorialSlide] = useState(0)
  const [playerName, setPlayerName] = useState("")
  const [selectedQuickstart, setSelectedQuickstart] = useState<number | null>(null)
  const [isCreating, setIsCreating] = useState(false)
  const [showTutorialDialog, setShowTutorialDialog] = useState(false)
  
  // Settings
  const [enableVoice, setEnableVoice] = useState(false)
  const [enableImages, setEnableImages] = useState(false)
  const [matureMode, setMatureMode] = useState(false)
  const [showAgeGate, setShowAgeGate] = useState(false)

  const handleMatureSwitch = (checked: boolean) => {
    if (!checked) {
      setMatureMode(false)
      return
    }
    setShowAgeGate(true)
  }

  const confirmMatureAge = async () => {
    setShowAgeGate(false)
    const gate = await getAdultStatus()
    const status = adultGateToLegacy(gate)
    if (!status.signedIn || !status.adult) {
      setMatureMode(false)
      toast.error(
        gate.kind === "error" ? gate.message : matureRequirementMessage(status),
      )
      return
    }
    setMatureMode(true)
  }

  const explainCreateError = (error: unknown) => {
    const message = error instanceof Error ? error.message : ""
    toast.error(contentModeErrorMessage(message) ?? "Couldn't start the adventure. If this keeps happening, check DATABASE_URL.")
  }

  const handleDismiss = useCallback(() => {
    if (onSkip) {
      onSkip()
    } else {
      onComplete()
    }
  }, [onSkip, onComplete])

  const handleQuickstart = useCallback(async () => {
    if (selectedQuickstart === null || !playerName.trim()) return
    
    setIsCreating(true)
    try {
      const character = QUICKSTART_CHARACTERS[selectedQuickstart]
      const session = await createGameSession("Solo Adventure", true, matureMode)
      const player = await joinGameSession(
        session.id, 
        character.name, 
        character.class, 
        character.race,
        character.stats
      )
      
      if (!player.id) throw new Error("Failed to create player")
      
      // Store settings in localStorage
      localStorage.setItem("eldoria_settings", JSON.stringify({
        enableVoice,
        enableImages,
        matureMode,
      }))
      
      router.push(`/game/${session.id}`)
    } catch (error) {
      explainCreateError(error)
      setIsCreating(false)
    }
  }, [selectedQuickstart, playerName, enableVoice, enableImages, matureMode, router])

  const handleCustomCharacter = useCallback(async () => {
    if (!playerName.trim()) return
    
    setIsCreating(true)
    try {
      const session = await createGameSession("Solo Adventure", true, matureMode)
      const player = await joinGameSession(session.id, playerName, "Fighter", "Human")
      
      if (!player.id) throw new Error("Failed to create player")
      
      // Store settings in localStorage for the character creator
      localStorage.setItem("eldoria_settings", JSON.stringify({
        enableVoice,
        enableImages,
        matureMode,
      }))
      
      router.push(`/game/${session.id}`)
    } catch (error) {
      explainCreateError(error)
      setIsCreating(false)
    }
  }, [playerName, enableVoice, enableImages, matureMode, router])

  // Welcome screen
  if (step === "welcome") {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg border-primary/20 shadow-2xl">
          <CardHeader className="text-center pb-2">
            <div className="mx-auto mb-4 size-16 rounded-full bg-primary/10 flex items-center justify-center">
              <Sparkles className="size-8 text-primary" />
            </div>
            <CardTitle className="font-display text-2xl">Welcome, Adventurer</CardTitle>
            <CardDescription className="text-base">
              Your epic journey in Eldoria awaits
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-sm text-muted-foreground text-center leading-relaxed">
              Eldoria is an AI-powered fantasy RPG. No experience needed — the AI Dungeon Master will guide you through combat, exploration, and storytelling.
            </p>
            
            <Separator />
            
            <div className="space-y-2">
              <Button 
                className="w-full" 
                size="lg"
                onClick={() => setStep("quickstart")}
              >
                <Zap data-icon="inline-start" />
                Quick Start
                <Badge variant="secondary" className="ml-2 text-[10px]">
                  Recommended
                </Badge>
              </Button>
              <p className="text-xs text-muted-foreground text-center">
                Jump in instantly with a pre-made character
              </p>
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              <Button 
                variant="outline" 
                onClick={() => setStep("tutorial")}
              >
                <BookOpen data-icon="inline-start" />
                Learn to Play
              </Button>
              <Button 
                variant="outline"
                onClick={() => setStep("custom")}
              >
                <Shield data-icon="inline-start" />
                Create Character
              </Button>
            </div>
            
            {onSkip && (
              <Button 
                variant="ghost" 
                className="w-full text-muted-foreground"
                onClick={onSkip}
              >
                Skip intro (returning player)
              </Button>
            )}
          </CardContent>
        </Card>
      </div>
    )
  }

  // Tutorial slides
  if (step === "tutorial") {
    const slide = TUTORIAL_SLIDES[tutorialSlide]
    const SlideIcon = slide.icon
    
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-xl border-primary/20 shadow-2xl">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between mb-2">
              <Badge variant="outline" className="text-xs">
                {tutorialSlide + 1} / {TUTORIAL_SLIDES.length}
              </Badge>
              <Progress 
                value={((tutorialSlide + 1) / TUTORIAL_SLIDES.length) * 100} 
                className="w-32 h-1.5"
              />
            </div>
            <div className="flex items-center gap-3">
              <div className="size-10 rounded-full bg-primary/10 flex items-center justify-center shrink-0">
                <SlideIcon className="size-5 text-primary" />
              </div>
              <CardTitle className="font-display text-xl">{slide.title}</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <ScrollArea className="h-[280px] pr-4">
              <div className="prose prose-sm prose-invert max-w-none">
                {slide.content.split("\n\n").map((paragraph, i) => (
                  <p key={i} className="text-sm text-muted-foreground leading-relaxed whitespace-pre-wrap">
                    {paragraph.split("**").map((part, j) => 
                      j % 2 === 1 ? <strong key={j} className="text-foreground">{part}</strong> : part
                    )}
                  </p>
                ))}
              </div>
            </ScrollArea>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  disabled={tutorialSlide === 0}
                  onClick={() => setTutorialSlide(tutorialSlide - 1)}
                >
                  <ChevronLeft data-icon="inline-start" />
                  Back
                </Button>
                <Button
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={handleDismiss}
                >
                  Close
                </Button>
              </div>

              {tutorialSlide < TUTORIAL_SLIDES.length - 1 ? (
                <Button onClick={() => setTutorialSlide(tutorialSlide + 1)}>
                  Next
                  <ChevronRight data-icon="inline-end" />
                </Button>
              ) : (
                <Button onClick={() => setStep("quickstart")}>
                  Start Playing
                  <Sparkles data-icon="inline-end" />
                </Button>
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Quickstart character selection
  if (step === "quickstart") {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-2xl border-primary/20 shadow-2xl">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="font-display text-xl">Quick Start</CardTitle>
                <CardDescription>Choose a hero and jump right in</CardDescription>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowTutorialDialog(true)}
                >
                  <Info className="size-4 mr-1" />
                  How to Play
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground"
                  onClick={handleDismiss}
                >
                  Back to Lobby
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Player name */}
            <div className="space-y-1.5">
              <Label htmlFor="player-name">Your Name</Label>
              <Input
                id="player-name"
                placeholder="Enter your adventurer name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="text-base"
              />
            </div>
            
            {/* Character selection */}
            <div className="grid sm:grid-cols-2 gap-3">
              {QUICKSTART_CHARACTERS.map((char, index) => {
                const Icon = char.icon
                const isSelected = selectedQuickstart === index
                
                return (
                  <button
                    key={char.name}
                    onClick={() => setSelectedQuickstart(index)}
                    className={cn(
                      "p-4 rounded-lg border text-left transition-all",
                      isSelected 
                        ? "border-primary bg-primary/5 ring-2 ring-primary/20" 
                        : "border-border hover:border-primary/40 hover:bg-muted/50"
                    )}
                  >
                    <div className="flex items-start gap-3">
                      <div className={cn(
                        "size-10 rounded-full flex items-center justify-center shrink-0",
                        isSelected ? "bg-primary/20" : "bg-muted"
                      )}>
                        <Icon className={cn("size-5", char.color)} />
                      </div>
                      <div className="min-w-0">
                        <div className="font-medium text-sm">{char.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {char.race} {char.class}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 line-clamp-2">
                          {char.description}
                        </p>
                      </div>
                    </div>
                  </button>
                )
              })}
            </div>
            
            {/* AI Settings */}
            <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-3">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                AI Features
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={enableVoice} onCheckedChange={setEnableVoice} />
                  <Volume2 className="size-4 text-muted-foreground" />
                  <span className="text-sm">Voice <span className="text-muted-foreground">(Legend)</span></span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={enableImages} onCheckedChange={setEnableImages} />
                  <ImageIcon className="size-4 text-muted-foreground" />
                  <span className="text-sm">Images <span className="text-muted-foreground">(Hero)</span></span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={matureMode} onCheckedChange={handleMatureSwitch} />
                  <AlertTriangle className="size-4 text-muted-foreground" />
                  <span className="text-sm">Mature</span>
                </label>
              </div>
              {matureMode && (
                <p className="text-xs text-amber-500">
                  Mature mode is explicit romance. Every character is a consenting adult aged 21 or older.
                </p>
              )}
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <Button variant="ghost" onClick={() => setStep("welcome")}>
                <ChevronLeft data-icon="inline-start" />
                Back
              </Button>
              <div className="flex gap-2">
                <Button 
                  variant="outline"
                  onClick={() => setStep("custom")}
                >
                  Customize Instead
                </Button>
                <Button
                  disabled={selectedQuickstart === null || !playerName.trim() || isCreating}
                  onClick={handleQuickstart}
                >
                  {isCreating ? (
                    <>
                      <Sparkles data-icon="inline-start" className="animate-spin" />
                      Creating...
                    </>
                  ) : (
                    <>
                      <Zap data-icon="inline-start" />
                      Start Adventure
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
        
        {/* Tutorial Dialog */}
        <Dialog open={showTutorialDialog} onOpenChange={setShowTutorialDialog}>
          <DialogContent className="max-w-md">
            <DialogHeader>
              <DialogTitle>How to Play</DialogTitle>
              <DialogDescription>
                Quick reference for new players
              </DialogDescription>
            </DialogHeader>
            <ScrollArea className="max-h-[60vh]">
              <div className="space-y-4 pr-4">
                {TUTORIAL_SLIDES.slice(1, 5).map((slide, i) => {
                  const Icon = slide.icon
                  return (
                    <div key={i} className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Icon className="size-4 text-primary" />
                        <span className="font-medium text-sm">{slide.title}</span>
                      </div>
                      <p className="text-xs text-muted-foreground pl-6">
                        {slide.content.split("\n")[0]}
                      </p>
                    </div>
                  )
                })}
              </div>
            </ScrollArea>
          </DialogContent>
        </Dialog>
        <AgeVerificationModal
          open={showAgeGate}
          onOpenChange={setShowAgeGate}
          onConfirm={() => void confirmMatureAge()}
        />
      </div>
    )
  }

  // Custom character (simplified - sends to full character creator)
  if (step === "custom") {
    return (
      <div className="min-h-dvh bg-background flex items-center justify-center p-4">
        <Card className="w-full max-w-lg border-primary/20 shadow-2xl">
          <CardHeader>
            <CardTitle className="font-display text-xl">Create Your Hero</CardTitle>
            <CardDescription>
              Build a fully customized character with your own stats, class, and backstory
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="custom-name">Your Name</Label>
              <Input
                id="custom-name"
                placeholder="Enter your adventurer name..."
                value={playerName}
                onChange={(e) => setPlayerName(e.target.value)}
                className="text-base"
              />
            </div>
            
            <div className="p-4 rounded-lg border border-border bg-muted/30">
              <p className="text-sm text-muted-foreground">
                The full character creator lets you:
              </p>
              <ul className="mt-2 text-sm text-muted-foreground space-y-1">
                <li className="flex items-center gap-2">
                  <Shield className="size-3.5 text-primary" />
                  Choose from 12 classes and 6 races
                </li>
                <li className="flex items-center gap-2">
                  <Dice6 className="size-3.5 text-primary" />
                  Roll or assign ability scores
                </li>
                <li className="flex items-center gap-2">
                  <Wand2 className="size-3.5 text-primary" />
                  Select spells if you&apos;re a spellcaster
                </li>
                <li className="flex items-center gap-2">
                  <BookOpen className="size-3.5 text-primary" />
                  Pick background and alignment
                </li>
              </ul>
            </div>
            
            {/* AI Settings */}
            <div className="p-3 rounded-lg border border-border bg-muted/30 space-y-3">
              <div className="text-xs font-medium text-muted-foreground uppercase tracking-wide">
                AI Features
              </div>
              <div className="grid grid-cols-3 gap-3">
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={enableVoice} onCheckedChange={setEnableVoice} />
                  <span className="text-sm">Voice <span className="text-muted-foreground">(Legend)</span></span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={enableImages} onCheckedChange={setEnableImages} />
                  <span className="text-sm">Images <span className="text-muted-foreground">(Hero)</span></span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <Switch checked={matureMode} onCheckedChange={handleMatureSwitch} />
                  <span className="text-sm">Mature</span>
                </label>
              </div>
            </div>
            
            <Separator />
            
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1">
                <Button variant="ghost" onClick={() => setStep("quickstart")}>
                  <ChevronLeft data-icon="inline-start" />
                  Back
                </Button>
                <Button
                  variant="ghost"
                  className="text-muted-foreground"
                  onClick={handleDismiss}
                >
                  Back to Lobby
                </Button>
              </div>
              <Button
                disabled={!playerName.trim() || isCreating}
                onClick={handleCustomCharacter}
              >
                {isCreating ? (
                  <>
                    <Sparkles data-icon="inline-start" className="animate-spin" />
                    Creating...
                  </>
                ) : (
                  <>
                    Continue to Creator
                    <ChevronRight data-icon="inline-end" />
                  </>
                )}
              </Button>
            </div>
          </CardContent>
        </Card>
        <AgeVerificationModal
          open={showAgeGate}
          onOpenChange={setShowAgeGate}
          onConfirm={() => void confirmMatureAge()}
        />
      </div>
    )
  }

  return null
}
