import { storyBeatDefById } from "@/lib/game/story-beats/authored"
import type { StoryBeatRecord } from "@/lib/game/story-beats/types"
import { readStoryBeats, writeStoryBeats } from "@/lib/game/quests/progress"

export function recordStoryBeat(
  memory: unknown,
  beatId: string,
  turn: number,
  textOverride?: string,
): { memory: Record<string, unknown>; recorded: boolean } {
  const def = storyBeatDefById(beatId)
  if (!def) return { memory: memory as Record<string, unknown>, recorded: false }
  const existing = readStoryBeats(memory)
  if (existing.some((b) => b.id === beatId)) {
    return { memory: memory as Record<string, unknown>, recorded: false }
  }
  const entry: StoryBeatRecord = {
    id: beatId,
    turn,
    title: def.title,
    text: textOverride ?? def.text,
  }
  return {
    memory: writeStoryBeats(memory, [...existing, entry]),
    recorded: true,
  }
}