import { npcDefinitionById } from "@/lib/world/npc-cast"
import type { StoryMemory } from "@/lib/game/story-memory"
import type { NarrationNpcVoice } from "@/lib/game/narration/types"

export function npcVoicesFromMemory(
  memory: Pick<StoryMemory, "npcs" | "companions" | "scene">,
  presentIds: readonly string[] = memory.scene.present ?? [],
): NarrationNpcVoice[] {
  const wanted = new Set(presentIds.map((id) => id.trim()).filter(Boolean))
  if (wanted.size === 0) return []
  const rows = [...memory.companions, ...memory.npcs]
  const voices: NarrationNpcVoice[] = []
  for (const row of rows) {
    const match =
      wanted.has(row.id) ||
      wanted.has(row.name) ||
      [...wanted].some((token) => token.toLowerCase() === row.name.toLowerCase())
    if (!match) continue
    const def = npcDefinitionById(row.id)
    voices.push({
      id: row.id,
      name: row.name,
      voice: row.voice || def?.voice || "distinct, grounded",
      personality: def?.traits?.join(", ") || row.traits?.join(", "),
      want: def?.want,
    })
  }
  if (voices.length === 0) {
    for (const id of presentIds) {
      const def = npcDefinitionById(id)
      if (!def) continue
      voices.push({
        id: def.id,
        name: def.name,
        voice: def.voice,
        personality: def.traits.join(", "),
        want: def.want,
      })
    }
  }
  return voices
}

export function buildNpcVoiceBlock(voices: readonly NarrationNpcVoice[]): string {
  if (voices.length === 0) return ""
  const lines = voices.map((row) => {
    const personality = row.personality ? `; personality: ${row.personality}` : ""
    const want = row.want ? `; want: ${row.want}` : ""
    return `- ${row.name}: voice ${row.voice}${personality}${want}. Speak in quoted dialogue.`
  })
  return `## NPC VOICES\nUse these authored voices. Do not flatten them into one narrator tone.\n${lines.join("\n")}`
}
