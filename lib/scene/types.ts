import type { LocationId } from "@/lib/game/locations"
import type { TimeOfDay } from "@/lib/game/world-clock"
import type { PortraitMood } from "@/lib/art/eldoria-plates"
import type { RomanceStage } from "@/lib/game/bonds/types"

export type SceneTier = "pg13" | "steamy"

export type ScenePose =
  | "standing"
  | "sitting"
  | "leaning"
  | "walking"
  | "talking"
  | "offering_gift"
  | "embrace"
  | "kiss"
  | "combat_ready"
  | "injured"
  | "resting"

export type SceneCharacterPosition = "left" | "center" | "right" | "background"

export interface SceneCharacter {
  id: string
  refSheetId: string
  outfitSet: string
  pose: ScenePose
  mood: PortraitMood
  stage?: RomanceStage
  visibleWounds?: string[]
  position: SceneCharacterPosition
}

export interface SceneSpec {
  version: 1
  turn: number
  locationId: LocationId | string
  locationSlug: string
  roomId?: string
  timeOfDay: TimeOfDay
  day: number
  characters: SceneCharacter[]
  mood: { tension: 1 | 2 | 3 | 4 | 5; beat: "quiet" | "rising" | "crisis" | "fallout" }
  combat?: { active: boolean; bossId?: string; phase?: 1 | 2 | 3 }
  tier: SceneTier
  aspect: "4:5" | "16:9"
}

export const SCENE_STYLE_VERSION = "fantasy-romance-painterly-cartoon-v1"

export const SCENE_VISION_MODEL_ID = "qwen/qwen3.7-flash" as const