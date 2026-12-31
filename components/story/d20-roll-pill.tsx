import type { StoryRoll } from "@/components/story/types"
import styles from "@/components/story/story.module.css"

function signedModifier(modifier: number): string {
  if (modifier === 0) return ""
  return modifier > 0 ? ` + ${modifier}` : ` − ${Math.abs(modifier)}`
}

export function d20RollAria(roll: StoryRoll): string {
  let label = `Natural ${roll.natural}`
  if (roll.modifier > 0) label += `, plus ${roll.modifier}`
  if (roll.modifier < 0) label += `, minus ${Math.abs(roll.modifier)}`
  label += `, total ${roll.total}`
  if (roll.dc != null) label += `, versus ${roll.dc}`
  if (roll.skill) label += `, ${roll.skill}`
  if (roll.outcome === "success") label += ", success"
  if (roll.outcome === "fail") label += ", not enough"
  return `${label}.`
}

export function D20RollPill({ roll }: { roll: StoryRoll }) {
  const outcome =
    roll.outcome === "success" ? "Success" : roll.outcome === "fail" ? "Not enough" : null
  return (
    <p
      className={styles.rollPill}
      data-testid="d20-roll-pill"
      data-outcome={roll.outcome ?? "open"}
      aria-label={d20RollAria(roll)}
    >
      <span className={styles.rollDie} aria-hidden="true">
        d20
      </span>
      <span>
        Natural {roll.natural}
        {signedModifier(roll.modifier)} = {roll.total}
        {roll.dc != null ? ` vs ${roll.dc}` : ""}
        {roll.skill ? ` · ${roll.skill}` : ""}
        {outcome ? ` · ${outcome}` : ""}
      </span>
    </p>
  )
}
