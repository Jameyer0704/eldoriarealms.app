"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { SceneStage } from "@/components/stage/scene-stage"
import type { SceneStageCombat, SceneStageSpeaker } from "@/components/stage/types"
import type { StageHotspotInput } from "@/lib/art/stage-hotspots"
import { interactTargetFromStageId } from "@/lib/game/play/world-interact"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { StageTalkTarget } from "@/lib/game/play/stage-model"
import type {
  ActorSpec,
  Exit,
  InteractTarget,
  LevelDef,
  TimeOfDay,
  Weather,
  WorldCanvasProps,
} from "@/lib/world3d/types"
import styles from "./play.module.css"

const LazyWorldCanvas = dynamic(
  () => import("@/components/world3d/world-canvas").then((mod) => ({ default: mod.WorldCanvas })),
  { ssr: false },
)

export function StageSlot({
  locationId,
  locationLabel,
  timeOfDay,
  weather,
  speaker,
  hotspots,
  combat,
  scene,
  talk,
  level,
  actors,
  worldTimeOfDay,
  worldWeather,
  onInteract,
  onExit,
  onHotspot,
}: {
  locationId: string
  locationLabel: string
  timeOfDay: string
  weather: string
  speaker: SceneStageSpeaker | null
  hotspots: StageHotspotInput[]
  combat: SceneStageCombat | null
  scene: ExploreScene | undefined
  talk: StageTalkTarget[]
  level: LevelDef
  actors: ActorSpec[]
  worldTimeOfDay: TimeOfDay
  worldWeather: Weather
  onInteract: (target: InteractTarget) => void
  onExit: (exit: Exit) => void
  onHotspot: (id: string) => void
}) {
  const [canvasReady, setCanvasReady] = useState(false)

  useEffect(() => {
    let cancelled = false
    void import("@/components/world3d/world-canvas").then((mod) => {
      if (!cancelled) setCanvasReady(mod.worldCanvasReady === true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  const canvasProps: WorldCanvasProps = {
    level,
    actors,
    timeOfDay: worldTimeOfDay,
    weather: worldWeather,
    combat: combat ?? undefined,
    onInteract,
    onExit,
    className: styles.worldCanvas,
  }

  if (canvasReady) {
    return (
      <div className={styles.stageSlot} data-testid="world-stage-slot">
        <LazyWorldCanvas {...canvasProps} />
      </div>
    )
  }

  return (
    <div className={styles.stageSlot} data-testid="world-stage-slot" data-stage-fallback="scene-stage">
      <SceneStage
        locationId={locationId}
        locationLabel={locationLabel}
        timeOfDay={timeOfDay}
        weather={weather}
        speaker={speaker}
        hotspots={hotspots}
        combat={combat}
        onHotspot={(id) => {
          const target = interactTargetFromStageId({
            hotspotId: id,
            scene,
            talk,
            levelHotspots: level.hotspots,
            exits: level.exits,
          })
          if (!target) {
            onHotspot(id)
            return
          }
          if (target.type === "exit") {
            onExit(target.exit)
            return
          }
          onInteract(target)
        }}
      />
    </div>
  )
}
