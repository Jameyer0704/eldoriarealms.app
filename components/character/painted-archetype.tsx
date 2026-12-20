import { ArchetypePresetThumb } from "@/components/character-creator/archetype-preset-thumb"

/** Preset hero thumbnail (Lyra creator-v1 art with relic fallback). */
export function PaintedArchetype({ id, size = 56 }: { id: string; size?: number }) {
  return <ArchetypePresetThumb id={id} size={size} />
}
