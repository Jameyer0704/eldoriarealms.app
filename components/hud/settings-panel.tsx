"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Switch } from "@/components/ui/switch"
import { Label } from "@/components/ui/label"
import { Separator } from "@/components/ui/separator"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet"
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Settings, Volume2, Image as ImageIcon, AlertTriangle, BookOpen, HelpCircle, MessageSquare, Dice6, Shield, Sparkles, Swords } from "lucide-react"
import { useGameSettings } from "@/contexts/game-settings"
import { RulesReferenceDialog } from "@/components/hud/rules-reference"
import { QuotaMeter } from "@/components/hud/quota-meter"
import { MATURE_CONTROLS_COPY } from "@/lib/ai/mature-controls-copy"
import type { HeatLevel, MatureCraft, TonePreset, ViolenceLevel } from "@/lib/ai/content-mode"
import { DEFAULT_MATURE_CRAFT } from "@/lib/ai/content-mode"
import { cn } from "@/lib/utils"

// ---------------------------------------------------------------------------
// How to Play tutorial content (compact, in-game version)
// ---------------------------------------------------------------------------

const HOW_TO_PLAY_SLIDES = [
  {
    icon: Sparkles,
    title: "Welcome to Eldoria",
    lines: [
      "Eldoria is an AI-powered D&D adventure. An intelligent Dungeon Master guides your story, responds to your actions, and makes every playthrough unique.",
      "Simply type what your character does — the DM handles the rest.",
    ],
  },
  {
    icon: MessageSquare,
    title: "Taking Actions",
    lines: [
      "Type your action in the box at the bottom and press Send. Be descriptive!",
      "Examples: \"I search the room for hidden traps.\" / \"I try to persuade the guard to let us through.\" / \"I attack the goblin with my sword.\"",
      "Use the Quick Actions buttons for common moves like Attack, Look Around, or Rest.",
    ],
  },
  {
    icon: Dice6,
    title: "Dice Rolls",
    lines: [
      "When the DM asks you to roll, a banner appears at the top of the screen. Open the Dice panel and roll the requested die.",
      "Hit \"Auto-Roll & Continue\" to let the game roll for you automatically.",
      "Your character's modifiers are applied automatically — you just pick up the result.",
    ],
  },
  {
    icon: Shield,
    title: "Your Character",
    lines: [
      "Open the sidebar to see your stats, HP, skills, inventory, and spell slots.",
      "HP (Hit Points): when it reaches 0 you start making Death Saving Throws — three successes to stabilise, three failures to die.",
      "Short Rest (1 hour): spend Hit Dice to recover HP. Long Rest (8 hours): regain all HP and spell slots.",
    ],
  },
  {
    icon: Swords,
    title: "Combat",
    lines: [
      "When combat starts the DM describes enemies. Roll Initiative (d20 + DEX) to determine turn order.",
      "On your turn: move up to your speed, take one Action (Attack, Cast a Spell, etc.), and one Bonus Action if you have one.",
      "Describe your attack and roll — the DM narrates the outcome.",
    ],
  },
] as const

function HowToPlayDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (v: boolean) => void }) {
  const [slide, setSlide] = useState(0)
  const current = HOW_TO_PLAY_SLIDES[slide]
  const Icon = current.icon

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) setSlide(0); onOpenChange(v) }}>
      <DialogContent className="max-w-md flex flex-col p-0">
        <DialogHeader className="px-5 pt-5 pb-0 shrink-0">
          <DialogTitle className="font-display text-lg flex items-center gap-2">
            <BookOpen className="size-5 text-primary" />
            How to Play
          </DialogTitle>
        </DialogHeader>

        <div className="flex-1 px-5 py-4 space-y-3">
          {/* Slide indicator */}
          <div className="flex gap-1.5">
            {HOW_TO_PLAY_SLIDES.map((_, i) => (
              <button
                key={i}
                onClick={() => setSlide(i)}
                className={`h-1 rounded-full transition-all ${
                  i === slide ? "bg-primary flex-1" : "bg-muted flex-none w-4"
                }`}
                aria-label={`Go to slide ${i + 1}`}
              />
            ))}
          </div>

          {/* Content */}
          <div className="rounded-xl border border-primary/20 bg-primary/5 p-4 space-y-3">
            <div className="flex items-center gap-2">
              <div className="size-8 rounded-lg bg-primary/10 flex items-center justify-center shrink-0">
                <Icon className="size-4 text-primary" />
              </div>
              <h3 className="font-semibold text-sm font-display">{current.title}</h3>
            </div>
            <ul className="space-y-2">
              {current.lines.map((line, i) => (
                <li key={i} className="text-xs text-muted-foreground leading-relaxed flex gap-2">
                  <span className="text-primary/40 shrink-0 mt-0.5">•</span>
                  <span>{line}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* Navigation */}
        <div className="flex items-center justify-between px-5 pb-4 shrink-0">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => setSlide((s) => Math.max(0, s - 1))}
            disabled={slide === 0}
            className="text-xs"
          >
            Previous
          </Button>
          <span className="text-xs text-muted-foreground">{slide + 1} / {HOW_TO_PLAY_SLIDES.length}</span>
          {slide < HOW_TO_PLAY_SLIDES.length - 1 ? (
            <Button size="sm" onClick={() => setSlide((s) => s + 1)} className="text-xs">
              Next
            </Button>
          ) : (
            <Button size="sm" onClick={() => { setSlide(0); onOpenChange(false) }} className="text-xs">
              Done
            </Button>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}

// ---------------------------------------------------------------------------
// Main settings panel
// ---------------------------------------------------------------------------

interface GameSettingsPanelProps {
  onShowTutorial?: () => void
  /** When set, the mature switch asks the game board to confirm and save it. */
  onMatureChange?: (enabled: boolean) => void
  craft?: MatureCraft
  onCraftChange?: (craft: MatureCraft) => void
  onFadeToBlack?: () => void
}

export function GameSettingsPanel({
  onShowTutorial,
  onMatureChange,
  craft = DEFAULT_MATURE_CRAFT,
  onCraftChange,
  onFadeToBlack,
}: GameSettingsPanelProps) {
  const settings = useGameSettings()
  const [rulesOpen, setRulesOpen] = useState(false)
  const [tutorialOpen, setTutorialOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)

  const handleHowToPlay = () => {
    setSheetOpen(false)
    if (onShowTutorial) {
      onShowTutorial()
    } else {
      setTutorialOpen(true)
    }
  }

  return (
    <>
      <HowToPlayDialog open={tutorialOpen} onOpenChange={setTutorialOpen} />
      <RulesReferenceDialog open={rulesOpen} onOpenChange={setRulesOpen} />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="min-h-11 min-w-11 size-11 shrink-0">
            <Settings className="size-4" />
            <span className="sr-only">Game Settings</span>
          </Button>
        </SheetTrigger>
        <SheetContent className="max-h-[var(--app-height,100dvh)] overflow-y-auto pb-[max(1rem,env(safe-area-inset-bottom))]">
          <SheetHeader>
            <SheetTitle className="font-display">Game Settings</SheetTitle>
            <SheetDescription>
              Customize your adventure experience
            </SheetDescription>
          </SheetHeader>

          <div className="mt-6 space-y-6">
            {/* Subscription usage */}
            <div className="rounded-lg border border-primary/15 bg-primary/[0.03] p-3">
              <QuotaMeter />
            </div>

            {/* AI Features */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                AI Features
              </h3>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Volume2 className="size-4 text-muted-foreground" />
                  <Label htmlFor="voice" className="text-sm font-normal">
                    Voice Narration
                  </Label>
                </div>
                <Switch
                  id="voice"
                  checked={settings.enableVoice}
                  onCheckedChange={settings.setEnableVoice}
                />
              </div>
              <p className="text-xs text-muted-foreground ml-7">
                Listen to DM narrations. Included with Legend.{" "}
                <a href="/pricing" className="text-primary hover:underline">See plans</a>
              </p>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <ImageIcon className="size-4 text-muted-foreground" />
                  <Label htmlFor="images" className="text-sm font-normal">
                    Scene Images
                  </Label>
                </div>
                <Switch
                  id="images"
                  checked={settings.enableImages}
                  onCheckedChange={settings.setEnableImages}
                />
              </div>
              <p className="text-xs text-muted-foreground ml-7">
                Generate AI artwork for key moments. Included with Hero.{" "}
                <a href="/pricing" className="text-primary hover:underline">See plans</a>
              </p>
            </div>

            <Separator />

            {/* Content Settings */}
            <div className="space-y-4">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Content Settings
              </h3>

              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <AlertTriangle className="size-4 text-amber-500" />
                  <Label htmlFor="mature" className="text-sm font-normal">
                    Mature Mode
                  </Label>
                </div>
                <Switch
                  id="mature"
                  checked={settings.matureMode}
                  onCheckedChange={(checked) =>
                    onMatureChange ? onMatureChange(checked) : settings.setMatureMode(checked)
                  }
                />
              </div>
              <p className="text-xs text-muted-foreground ml-7">
                Opt-in explicit fiction for adults 18+. Off by default. The narrator follows your
                choices — including darker beats only when you steer there.
                <span className="text-amber-500"> Requires a signed-in 18+ account.</span>
              </p>

              {settings.matureMode && onCraftChange && (
                <div className="ml-0 sm:ml-7 space-y-4 pt-2 border-t border-border/60">
                  <div>
                    <h4 className="text-sm font-medium">{MATURE_CONTROLS_COPY.sectionTitle}</h4>
                    <p className="text-xs text-muted-foreground mt-1">{MATURE_CONTROLS_COPY.blurb}</p>
                  </div>

                  <CraftChipRow
                    label={MATURE_CONTROLS_COPY.heatLabel}
                    value={craft.heat}
                    options={(
                      Object.entries(MATURE_CONTROLS_COPY.heat) as [HeatLevel, string][]
                    ).map(([id, label]) => ({ id, label }))}
                    onChange={(heat) => onCraftChange({ ...craft, heat })}
                  />
                  <CraftChipRow
                    label={MATURE_CONTROLS_COPY.violenceLabel}
                    value={craft.violence}
                    options={(
                      Object.entries(MATURE_CONTROLS_COPY.violence) as [ViolenceLevel, string][]
                    ).map(([id, label]) => ({ id, label }))}
                    onChange={(violence) => onCraftChange({ ...craft, violence })}
                  />
                  <CraftChipRow
                    label={MATURE_CONTROLS_COPY.toneLabel}
                    value={craft.tone}
                    options={(
                      Object.entries(MATURE_CONTROLS_COPY.tone) as [TonePreset, string][]
                    ).map(([id, label]) => ({ id, label }))}
                    onChange={(tone) => onCraftChange({ ...craft, tone })}
                  />

                  {onFadeToBlack && (
                    <div className="space-y-1">
                      <Button
                        type="button"
                        variant="outline"
                        className="w-full min-h-11 text-base"
                        onClick={onFadeToBlack}
                      >
                        {MATURE_CONTROLS_COPY.fade}
                      </Button>
                      <p className="text-xs text-muted-foreground">{MATURE_CONTROLS_COPY.fadeHint}</p>
                    </div>
                  )}

                  {onMatureChange && (
                    <div className="space-y-1">
                      <Button
                        type="button"
                        variant="secondary"
                        className="w-full min-h-11 text-base"
                        onClick={() => onMatureChange(false)}
                      >
                        {MATURE_CONTROLS_COPY.pg13}
                      </Button>
                      <p className="text-xs text-muted-foreground">{MATURE_CONTROLS_COPY.pg13Hint}</p>
                    </div>
                  )}
                </div>
              )}
            </div>

            <Separator />

            {/* Help Links */}
            <div className="space-y-3">
              <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
                Help
              </h3>

              <div className="space-y-2">
                <Button
                  variant="ghost"
                  className="w-full justify-start h-9 px-3"
                  onClick={handleHowToPlay}
                >
                  <BookOpen className="size-4 mr-2" />
                  How to Play
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start h-9 px-3"
                  onClick={() => {
                    setSheetOpen(false)
                    setRulesOpen(true)
                  }}
                >
                  <HelpCircle className="size-4 mr-2" />
                  D&D Rules Reference
                </Button>
              </div>
            </div>

            <Separator />

            <div className="text-center">
              <p className="text-[10px] text-muted-foreground">
                Eldoria: Living Realms v0.2.0
                <br />
                Powered by xAI Grok
              </p>
            </div>
          </div>
        </SheetContent>
      </Sheet>
    </>
  )
}

function CraftChipRow<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string
  value: T
  options: { id: T; label: string }[]
  onChange: (id: T) => void
}) {
  return (
    <div className="flex flex-col gap-2">
      <span className="text-xs font-medium text-muted-foreground">{label}</span>
      <div className="flex flex-col gap-2">
        {options.map((opt) => (
          <button
            key={opt.id}
            type="button"
            aria-pressed={value === opt.id}
            onClick={() => onChange(opt.id)}
            className={cn(
              "min-h-11 flex-1 text-base rounded-lg border px-3 transition-colors",
              value === opt.id
                ? "border-primary bg-primary/10 text-primary"
                : "border-border hover:border-primary/35",
            )}
          >
            {opt.label}
          </button>
        ))}
      </div>
    </div>
  )
}
