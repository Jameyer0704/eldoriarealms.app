"use client"

import { useEffect, useRef, useState } from "react"
import { toast } from "sonner"
import { saveDmLength, savePacingNote } from "@/app/actions/pacing-actions"
import { PACING_PRESETS } from "@/lib/game/pacing-note"
import { DEV_THREAD_FIXTURE_ID } from "@/lib/game/dev-thread-fixture"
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
import { Settings, Volume2, Image as ImageIcon, AlertTriangle, BookOpen, HelpCircle } from "lucide-react"
import { COACH_REPLAY_EVENT } from "@/lib/game/coach-marks"
import { useGameSettings } from "@/contexts/game-settings"
import { RulesReferenceDialog } from "@/components/hud/rules-reference"
import { QuotaMeter } from "@/components/hud/quota-meter"
import { MATURE_CONTROLS_COPY } from "@/lib/ai/mature-controls-copy"
import type { HeatLevel, MatureCraft, TonePreset, ViolenceLevel } from "@/lib/ai/content-mode"
import { DEFAULT_MATURE_CRAFT } from "@/lib/ai/content-mode"
import { DifficultyPicker } from "@/components/game/difficulty-picker"
import type { DifficultyMode } from "@/lib/game/difficulty"
import { cn } from "@/lib/utils"
import { ReadingComfort } from "@/components/hud/reading-comfort"
import styles from "./reader-sheet.module.css"
import {
  DEFAULT_DM_LENGTH,
  DM_LENGTH_OPTIONS,
  type DmLength,
} from "@/lib/game/dm-length"

interface GameSettingsPanelProps {
  onShowTutorial?: () => void
  /** When set, the mature switch asks the game board to confirm and save it. */
  onMatureChange?: (enabled: boolean) => void
  craft?: MatureCraft
  onCraftChange?: (craft: MatureCraft) => void
  onFadeToBlack?: () => void
  onUpgrade?: () => void
  onDifficultyChange?: (mode: DifficultyMode) => void
  sessionId?: string
  initialPacingNote?: string
  onPacingNoteChange?: (note: string | null) => void
  initialDmLength?: DmLength
  onDmLengthChange?: (length: DmLength) => void
  canEditDmLength?: boolean
}

export function GameSettingsPanel({
  onMatureChange,
  craft = DEFAULT_MATURE_CRAFT,
  onCraftChange,
  onFadeToBlack,
  onUpgrade,
  onDifficultyChange,
  sessionId,
  initialPacingNote,
  onPacingNoteChange,
  initialDmLength,
  onDmLengthChange,
  canEditDmLength,
}: GameSettingsPanelProps) {
  const settings = useGameSettings()
  const [rulesOpen, setRulesOpen] = useState(false)
  const [sheetOpen, setSheetOpen] = useState(false)
  const [draft, setDraft] = useState(initialPacingNote ?? "")
  const [savingNote, setSavingNote] = useState(false)
  const [length, setLength] = useState<DmLength>(initialDmLength ?? DEFAULT_DM_LENGTH)
  const [pendingLength, setPendingLength] = useState(false)
  const lengthLock = useRef(false)

  useEffect(() => {
    setDraft(initialPacingNote ?? "")
  }, [initialPacingNote])

  useEffect(() => {
    setLength(initialDmLength ?? DEFAULT_DM_LENGTH)
  }, [initialDmLength])

  const chooseLength = async (next: DmLength) => {
    if (!sessionId || lengthLock.current || next === length) return
    const previous = length
    lengthLock.current = true
    setLength(next)
    setPendingLength(true)
    try {
      const result = await saveDmLength(sessionId, next)
      if (!result.ok) {
        setLength(previous)
        const copy =
          result.code === "FORBIDDEN"
            ? "Only the adventure owner can set the narration length."
            : result.code === "RATE"
              ? "Too many changes. Try again in a minute."
              : result.code === "NOT_FOUND"
                ? "This adventure is no longer available."
                : "That length can't be saved."
        toast.error(copy)
        return
      }
      onDmLengthChange?.(result.dmLength)
      toast.success("Narration length saved.")
    } catch {
      setLength(previous)
      toast.message("That length can't be saved.")
    } finally {
      lengthLock.current = false
      setPendingLength(false)
    }
  }

  const persistNote = async (raw: string) => {
    if (!sessionId || savingNote) return
    setSavingNote(true)
    try {
      const result = await savePacingNote(sessionId, raw)
      if (!result.ok) {
        const copy =
          result.code === "FICTION_LIMIT"
            ? "That note can't steer the story. Try a different one."
            : result.code === "FORBIDDEN"
              ? "Only people in this adventure can set the direction."
              : result.code === "RATE"
                ? "Too many changes. Try again in a minute."
                : result.code === "NOT_FOUND"
                  ? "This adventure is no longer available."
                  : "That note can't be saved."
        toast.error(copy)
        return
      }
      onPacingNoteChange?.(result.pacingNote)
      toast.success(result.pacingNote ? "Story direction saved." : "Story direction cleared.")
    } finally {
      setSavingNote(false)
    }
  }

  const handleHowToPlay = () => {
    setSheetOpen(false)
    window.dispatchEvent(new CustomEvent(COACH_REPLAY_EVENT, { detail: { id: "play" } }))
  }

  return (
    <>
      <RulesReferenceDialog open={rulesOpen} onOpenChange={setRulesOpen} />

      <Sheet open={sheetOpen} onOpenChange={setSheetOpen}>
        <SheetTrigger asChild>
          <Button variant="ghost" size="icon" className="min-h-11 min-w-11 size-11 shrink-0" aria-label="Game settings">
            <Settings className="size-4" />
          </Button>
        </SheetTrigger>
        <SheetContent className={cn(styles.sheet, "w-full max-h-[var(--app-height,100dvh)]")}>
          <SheetHeader className="shrink-0">
            <SheetTitle className="font-display">Game Settings</SheetTitle>
            <SheetDescription>
              Customize your adventure experience
            </SheetDescription>
          </SheetHeader>

          <div className={cn(styles.settings, "space-y-6 px-4")}>
            {/* Subscription usage */}
            {(process.env.NODE_ENV === "production" || sessionId !== DEV_THREAD_FIXTURE_ID) && (
              <div className="rounded-lg border border-primary/15 bg-primary/[0.03] p-3 empty:hidden">
                <QuotaMeter onUpgrade={onUpgrade} sessionId={sessionId} />
              </div>
            )}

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

            <ReadingComfort />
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

              <div className="space-y-2 pt-2">
                <h4 className="text-sm font-medium">Challenge</h4>
                <p className="text-xs text-muted-foreground">You can change this between scenes.</p>
                <DifficultyPicker
                  value={settings.difficulty}
                  onChange={(mode) => {
                    settings.setDifficulty(mode)
                    onDifficultyChange?.(mode)
                  }}
                />
              </div>

              {sessionId ? (
                <div className="space-y-2 pt-2 min-w-0">
                  {/* Presets: More dialogue, Slow-burn tension, Snappier combat, Cozy & descriptive */}
                  <h4 className="text-sm font-medium">Story Direction</h4>
                  <p className="text-xs text-muted-foreground">
                    A pacing preference for this adventure. It never overrides the narrator&apos;s rules.
                  </p>
                  <label htmlFor="story-direction-note" className="text-sm font-medium">
                    Story direction note
                  </label>
                  <textarea
                    id="story-direction-note"
                    value={draft}
                    maxLength={240}
                    rows={3}
                    disabled={savingNote}
                    placeholder="Optional. One line for the narrator, such as more dialogue or a slower scene."
                    onChange={(event) => setDraft(event.target.value)}
                    className="text-base min-h-24 w-full min-w-0 rounded-lg border border-border bg-background px-3 py-2"
                  />
                  <p className="text-xs text-muted-foreground tabular-nums">{draft.length}/240</p>
                  <div className="flex flex-col gap-2 min-w-0">
                    {PACING_PRESETS.map((preset) => (
                      <button
                        key={preset.id}
                        type="button"
                        aria-pressed={draft === preset.label}
                        className={cn(
                          "min-h-11 w-full max-w-full text-base text-left rounded-lg border px-3 transition-colors",
                          draft === preset.label
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border hover:border-primary/35",
                        )}
                        onClick={() => setDraft(preset.label)}
                      >
                        {preset.label}
                      </button>
                    ))}
                  </div>
                  <div className="flex flex-col gap-2">
                    <button
                      type="button"
                      className="min-h-11 w-full text-base rounded-lg border border-primary bg-primary/10"
                      disabled={savingNote}
                      onClick={() => void persistNote(draft)}
                    >Save</button>
                    <button
                      type="button"
                      className="min-h-11 w-full text-base rounded-lg border border-border"
                      disabled={savingNote}
                      onClick={() => {
                        setDraft("")
                        void persistNote("")
                      }}
                    >Clear</button>
                  </div>
                </div>
              ) : null}

              {sessionId && canEditDmLength ? (
                <div className="space-y-2 pt-2 min-w-0">
                  <h4 className="text-sm font-medium">Narration Length</h4>
                  <p className="text-xs text-muted-foreground">
                    How long each narrator reply runs. It never overrides the story rules.
                  </p>
                  <div className="flex flex-col gap-2 min-w-0">
                    {DM_LENGTH_OPTIONS.map((option) => (
                      <button
                        key={option.id}
                        type="button"
                        aria-pressed={length === option.id}
                        disabled={pendingLength}
                        className={cn(
                          "min-h-[44px] w-full max-w-full rounded-full border px-3 text-base",
                          length === option.id
                            ? "border-primary bg-primary/10 text-primary"
                            : "border-border",
                        )}
                        onClick={() => void chooseLength(option.id)}
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                </div>
              ) : null}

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
                  className="w-full justify-start min-h-11 px-3 text-base"
                  onClick={handleHowToPlay}
                >
                  <BookOpen className="size-4 mr-2" />
                  How to Play
                </Button>
                <Button
                  variant="ghost"
                  className="w-full justify-start min-h-11 px-3 text-base"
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
