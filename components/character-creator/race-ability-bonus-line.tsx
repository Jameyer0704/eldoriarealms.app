import { formatRacialAbilityBonusLabel } from "@/lib/character-creator/ability-scores"
import type { CharacterRace } from "@/lib/types"
import { cn } from "@/lib/utils"

export function RaceAbilityBonusLine({
  race,
  className,
}: {
  race: CharacterRace | null
  className?: string
}) {
  const label = formatRacialAbilityBonusLabel(race)
  if (!label) return null
  return (
    <span className={cn("text-xs font-medium text-primary tabular-nums", className)} aria-label={`Ability bonuses: ${label}`}>
      {label}
    </span>
  )
}