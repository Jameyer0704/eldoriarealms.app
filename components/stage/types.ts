import type { PortraitMood, TimeOfDay } from "@/lib/art/eldoria-plates"
import type { StageHotspotInput } from "@/lib/art/stage-hotspots"
import type { StageWeather } from "@/lib/art/stage-plates"

export type { PortraitMood, TimeOfDay, StageHotspotInput, StageWeather }

export type SceneStageLayout = "stage" | "banner"

export type SceneStageSpeaker = {
  id: string
  name: string
  mood?: PortraitMood | string
  side?: "left" | "right"
}

export type SceneStageCombat = {
  name: string
  enemyId?: string
  portraitSrc?: string
  hp: number
  maxHp: number
}

export type SceneStageProps = {
  locationId: string
  locationLabel?: string
  timeOfDay?: TimeOfDay | string
  weather?: StageWeather | string
  speaker?: SceneStageSpeaker | null
  hotspots?: StageHotspotInput[]
  combat?: SceneStageCombat | null
  layout?: SceneStageLayout
  collapsed?: boolean
  reducedMotion?: boolean
  motion?: "full" | "static"
  className?: string
  onHotspot?: (id: string) => void
  onToggleCollapsed?: () => void
}
