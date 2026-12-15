import type { CharacterMeta } from "@/lib/game/character-meta"

export function heroPortraitAssetKey(meta: CharacterMeta | null): string | null {
  if (meta?.archetypeId) return `archetype.${meta.archetypeId}`
  const t = meta?.archetypeTitle?.toLowerCase() ?? ""
  if (t.includes("knight")) return "archetype.knight"
  if (t.includes("scholar")) return "archetype.scholar"
  if (t.includes("shadow")) return "archetype.shadow"
  if (t.includes("wanderer")) return "archetype.wanderer"
  if (t.includes("devoted")) return "archetype.devoted"
  if (t.includes("enchant")) return "archetype.enchantress"
  return "archetype.wanderer"
}
