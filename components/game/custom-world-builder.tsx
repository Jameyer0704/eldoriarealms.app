"use client"

// Settings: High Fantasy Kingdom, Gothic Court, Arcane Academy, Pirate Archipelago, Cozy Village, Ashen Frontier
// Companions: Rival Knight, Velvet Spy, Brooding Mage, Warm Innkeeper, Rogue Scholar, Oathbound Guardian
import { useState } from "react"
import {
  CUSTOM_COMPANIONS,
  CUSTOM_SETTINGS,
  type CustomCompanionId,
  type CustomSettingId,
} from "@/lib/game/custom-world"
import { cn } from "@/lib/utils"

export function CustomWorldBuilder({
  disabled,
  onBegin,
}: {
  disabled: boolean
  onBegin: (seed: { settingId: CustomSettingId; companionId: CustomCompanionId; premise: string }) => void
}) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [settingId, setSettingId] = useState<CustomSettingId | null>(null)
  const [companionId, setCompanionId] = useState<CustomCompanionId | null>(null)
  const [premise, setPremise] = useState("")

  return (
    <div className="min-w-0 max-w-full overflow-x-hidden space-y-3 rounded-xl border border-border/60 bg-muted/20 p-4">
      <div>
        <p className="eyebrow mb-1">Custom world</p>
        <p className="text-sm text-muted-foreground leading-relaxed">
          Three choices, then your hero. This stays PG-13.
        </p>
      </div>

      {step === 1 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Step 1 of 3 — World setting</p>
          {CUSTOM_SETTINGS.map((setting) => (
            <button
              key={setting.id}
              type="button"
              aria-pressed={settingId === setting.id}
              disabled={disabled}
              className={cn(
                "min-h-11 w-full rounded-xl border px-3 text-left text-sm transition-colors",
                settingId === setting.id
                  ? "border-primary bg-primary/10"
                  : "border-border/60 bg-muted/30",
              )}
              onClick={() => {
                setSettingId(setting.id)
                setStep(2)
              }}
            >
              {setting.label}
            </button>
          ))}
        </div>
      ) : null}

      {step === 2 ? (
        <div className="space-y-2">
          <p className="text-sm font-medium">Step 2 of 3 — Starting companion</p>
          {CUSTOM_COMPANIONS.map((companion) => (
            <button
              key={companion.id}
              type="button"
              aria-pressed={companionId === companion.id}
              disabled={disabled}
              className={cn(
                "min-h-11 w-full rounded-xl border px-3 text-left text-sm transition-colors",
                companionId === companion.id
                  ? "border-primary bg-primary/10"
                  : "border-border/60 bg-muted/30",
              )}
              onClick={() => {
                setCompanionId(companion.id)
                setStep(3)
              }}
            >
              {companion.label}
            </button>
          ))}
          <button type="button" className="min-h-11 w-full text-sm text-muted-foreground" onClick={() => setStep(1)}>
            Back
          </button>
        </div>
      ) : null}

      {step === 3 ? (
        <div className="space-y-3">
          <p className="text-sm font-medium">Step 3 of 3 — Opening hook</p>
          <label htmlFor="custom-world-hook" className="text-sm">
            Opening hook (optional)
          </label>
          <textarea
            id="custom-world-hook"
            maxLength={300}
            rows={4}
            value={premise}
            disabled={disabled}
            className="text-base min-h-24 w-full rounded-md border border-primary/25 bg-background px-3 py-2"
            onChange={(e) => setPremise(e.target.value)}
          />
          <p className="text-xs text-muted-foreground">{premise.length} / 300</p>
          <button
            type="button"
            className="min-h-12 w-full rounded-md bg-primary text-primary-foreground text-base font-medium"
            disabled={disabled || !settingId || !companionId}
            onClick={() => {
              if (!settingId || !companionId) return
              onBegin({ settingId, companionId, premise })
            }}
          >
            Begin this world
          </button>
          <button type="button" className="min-h-11 w-full text-sm text-muted-foreground" onClick={() => setStep(2)}>
            Back
          </button>
        </div>
      ) : null}
    </div>
  )
}