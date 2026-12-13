"use client"

import { useAmbience } from "@/hooks/useAmbience"
import { useReaderPreferences } from "@/hooks/useReaderPreferences"
import { unlockSfx } from "@/lib/audio/sfx"
import type { AmbienceScene } from "@/lib/audio/ambience"
import type { ReaderFontSize, ReaderLineComfort } from "@/lib/game/reader-preferences"
import { cn } from "@/lib/utils"

// Size controls use aria-label="Small narration text" and aria-label="Largest narration text".
const FONT_OPTIONS: { id: ReaderFontSize; label: string; name: string }[] = [
  { id: "sm", label: "S", name: "Small narration text" },
  { id: "base", label: "M", name: "Default narration text" },
  { id: "lg", label: "L", name: "Large narration text" },
  { id: "xl", label: "XL", name: "Largest narration text" },
]

const LINE_OPTIONS: { id: ReaderLineComfort; label: string }[] = [
  { id: "normal", label: "Normal" },
  { id: "relaxed", label: "Relaxed" },
]

export function ReadingComfort() {
  const { prefs, setFontSize, setLineComfort, setSfxEnabled } = useReaderPreferences()
  const ambience = useAmbience()

  return (
    <div className="space-y-4">
      <h3 className="text-sm font-medium text-muted-foreground uppercase tracking-wide">
        Reading comfort
      </h3>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-font-label">
          Narration size
        </span>
        <div className="grid grid-cols-4 gap-2" role="group" aria-labelledby="reader-font-label">
          {FONT_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={prefs.fontSize === opt.id}
              aria-label={opt.name}
              onClick={() => setFontSize(opt.id)}
              className={cn(
                "min-h-11 min-w-11 rounded-lg border text-base",
                prefs.fontSize === opt.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-leading-label">
          Line spacing
        </span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="reader-leading-label">
          {LINE_OPTIONS.map((opt) => (
            <button
              key={opt.id}
              type="button"
              aria-pressed={prefs.lineComfort === opt.id}
              onClick={() => setLineComfort(opt.id)}
              className={cn(
                "min-h-11 rounded-lg border text-base",
                prefs.lineComfort === opt.id
                  ? "border-primary bg-primary/10 text-primary"
                  : "border-border",
              )}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-sfx-label">
          Sound effects
        </span>
        <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="reader-sfx-label">
          <button
            type="button"
            aria-pressed={!prefs.sfxEnabled}
            onClick={() => setSfxEnabled(false)}
            className={cn(
              "min-h-11 rounded-lg border text-base",
              !prefs.sfxEnabled ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
          >
            Off
          </button>
          <button
            type="button"
            aria-pressed={prefs.sfxEnabled}
            onClick={() => {
              unlockSfx()
              setSfxEnabled(true)
            }}
            className={cn(
              "min-h-11 rounded-lg border text-base",
              prefs.sfxEnabled ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
          >
            On
          </button>
        </div>
        <p className="text-xs text-muted-foreground">
          Soft chimes when you roll dice, level up, or save a page. Off until you turn it on.
        </p>
      </div>
      {/* Scene labels: Tavern Hearth, Gentle Rain, Ancient Forest Wind, Deep Cavern */}
      <div className="space-y-2">
        <span className="text-xs font-medium text-muted-foreground" id="reader-ambience-label">
          Ambience
        </span>
        <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-labelledby="reader-ambience-label">
          <button
            type="button"
            aria-pressed={ambience.scene === "off"}
            className={cn(
              "inline-flex min-h-11 items-center rounded-lg border px-3 text-base break-words",
              ambience.scene === "off" ? "border-primary bg-primary/10 text-primary" : "border-border",
            )}
            onClick={() => ambience.chooseScene("off")}
          >
            Off
          </button>
          {(Object.keys(ambience.recipes) as Exclude<AmbienceScene, "off">[]).map((id) => (
            <button
              key={id}
              type="button"
              aria-pressed={ambience.scene === id}
              className={cn(
                "inline-flex min-h-11 items-center rounded-lg border px-3 text-base break-words",
                ambience.scene === id ? "border-primary bg-primary/10 text-primary" : "border-border",
              )}
              onClick={() => ambience.chooseScene(id)}
            >
              {ambience.recipes[id].label}
            </button>
          ))}
        </div>
        <label className="block min-h-11 min-w-0 text-base" htmlFor="reader-ambience-volume">
          Volume
          <input
            id="reader-ambience-volume"
            type="range"
            min={0}
            max={100}
            step={1}
            value={ambience.volume}
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={ambience.volume}
            className="block h-11 w-full max-w-full"
            onChange={(event) => ambience.setVolume(Number(event.target.value))}
          />
        </label>
        <p className="text-xs text-muted-foreground break-words">
          {ambience.playing
            ? "Playing quietly. It pauses if you leave this tab."
            : "Tap a sound to play. A reload stays silent until you tap again."}
        </p>
      </div>
    </div>
  )
}