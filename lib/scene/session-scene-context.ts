import "server-only"

import { and, eq } from "drizzle-orm"
import { storyMemoryFromDb } from "@/lib/ai/story-memory-updater"
import { db } from "@/lib/db/index"
import { gameSessions, players } from "@/lib/db/schema"
import {
  createEmptyStoryMemory,
  parseStoryMemory,
  type StoryMemory,
} from "@/lib/game/story-memory"
import {
  defaultAppearanceForLegacyMeta,
  parseAppearance,
  presetAppearance,
  type CharacterAppearance,
} from "@/lib/game/appearance"

export type SceneSessionContext = {
  memory: StoryMemory
  appearance: CharacterAppearance
  playerLocation: string | null
  sessionId: string | null
}

function appearanceFromMemory(memory: StoryMemory, characterClass?: string): CharacterAppearance {
  const raw = (memory as { heroine?: { appearance?: unknown } }).heroine?.appearance
  const parsed = parseAppearance(raw)
  if (parsed) return parsed
  return characterClass
    ? presetAppearance(characterClass)
    : defaultAppearanceForLegacyMeta(characterClass)
}

function fallbackMemory(input: {
  location?: string
  characterClass?: string
  characterLook?: string
}): StoryMemory {
  const memory = createEmptyStoryMemory({ pronouns: "she/her", loveInterest: "anyone" })
  memory.scene.where = input.location?.trim() || "Eldoria"
  memory.scene.present = []
  if (input.characterLook?.trim()) {
    memory.lookVibe = input.characterLook.slice(0, 120)
  }
  void input.characterClass
  return memory
}

export async function loadSceneSessionContext(input: {
  userId: string
  sessionId?: string | null
  location?: string
  characterClass?: string
  characterLook?: string
}): Promise<SceneSessionContext | { error: "forbidden" | "not_found" }> {
  if (!input.sessionId) {
    const memory = fallbackMemory(input)
    return {
      memory,
      appearance: appearanceFromMemory(memory, input.characterClass),
      playerLocation: input.location ?? null,
      sessionId: null,
    }
  }

  const [sessionRow] = await db
    .select({
      story_memory: gameSessions.story_memory,
      owner_user_id: gameSessions.owner_user_id,
    })
    .from(gameSessions)
    .where(eq(gameSessions.id, input.sessionId))
    .limit(1)

  if (!sessionRow) return { error: "not_found" }

  const [playerRow] = await db
    .select({ location: players.location, character_class: players.character_class })
    .from(players)
    .where(and(eq(players.session_id, input.sessionId), eq(players.user_id, input.userId)))
    .limit(1)

  const allowed = sessionRow.owner_user_id === input.userId || playerRow != null
  if (!allowed) return { error: "forbidden" }

  const baseFallback = fallbackMemory(input)
  const memory =
    parseStoryMemory(sessionRow.story_memory) ??
    storyMemoryFromDb(sessionRow.story_memory, baseFallback)

  return {
    memory,
    appearance: appearanceFromMemory(
      memory,
      input.characterClass ?? playerRow?.character_class ?? undefined,
    ),
    playerLocation: playerRow?.location ?? input.location ?? null,
    sessionId: input.sessionId,
  }
}