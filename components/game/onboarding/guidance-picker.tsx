"use client"

import { GUIDANCE_MODES } from "@/lib/world2d/tutorial"
import type { GuidanceMode } from "@/lib/game/content/rules-glossary"
import styles from "./onboarding.module.css"

export function GuidancePicker({
  value,
  onChange,
}: {
  value: GuidanceMode
  onChange: (mode: GuidanceMode) => void
}) {
  const selected = GUIDANCE_MODES.find((mode) => mode.id === value)
  return (
    <div data-testid="learn-guidance-picker">
      <p className={styles.kicker}>Guidance</p>
      <div className={styles.schemeRow} role="group" aria-label="Hint frequency">
        {GUIDANCE_MODES.map((mode) => (
          <button
            key={mode.id}
            type="button"
            className={styles.ghost}
            aria-pressed={value === mode.id}
            onClick={() => onChange(mode.id)}
          >
            {mode.label}
          </button>
        ))}
      </div>
      <p className={styles.muted}>{selected?.help}</p>
    </div>
  )
}
