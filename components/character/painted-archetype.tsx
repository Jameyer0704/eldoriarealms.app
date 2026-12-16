import { WorldItem } from "@/components/game/world-props"

// Existing painted objects, not stock faces or mock portraits of the player.
const relics: Record<string, string> = {
  enchantress: "Staff", "tide-sorceress": "Staff",
  scholar: "Spellbook", "star-archivist": "Spellbook",
  shadow: "Dagger", "quiet-knife": "Dagger",
  knight: "Shield", "lantern-knight": "Shield",
  wanderer: "Bow", "briar-ranger": "Bow",
  devoted: "Healing Potion", "hearth-cleric": "Healing Potion",
}

export function PaintedArchetype({ id, size = 56 }: { id: string; size?: number }) {
  const relic = Object.hasOwn(relics, id) ? relics[id] : "Travel Pack"
  return (
    <span aria-hidden="true" className="shrink-0 inline-grid place-items-center overflow-hidden rounded-lg border border-[#bc9565]/65 bg-[#211a2a]">
      <WorldItem name={relic} size={size} />
    </span>
  )
}
