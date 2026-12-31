"use client"

import dynamic from "next/dynamic"
import { useEffect, useState } from "react"
import { createPortal } from "react-dom"
import { HotspotLayer } from "@/components/stage/hotspot-layer"
import { SceneStage } from "@/components/stage/scene-stage"
import type { SceneStageCombat, SceneStageSpeaker } from "@/components/stage/types"
import { clampStageHotspots, type StageHotspotInput } from "@/lib/art/stage-hotspots"
import { interactTargetFromStageId } from "@/lib/game/play/world-interact"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { liftHotspotsAbovePlayHud, type StageTalkTarget } from "@/lib/game/play/stage-model"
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
  const [shell, setShell] = useState<HTMLElement | null>(null)
  const [compactHotspots, setCompactHotspots] = useState(false)

  useEffect(() => {
    let cancelled = false
    void import("@/components/world3d/world-canvas").then((mod) => {
      if (!cancelled) setCanvasReady(mod.worldCanvasReady === true)
    })
    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    setShell(document.querySelector<HTMLElement>('[data-testid="game-shell"]'))
    const media = window.matchMedia("(max-width: 639px)")
    const update = () => setCompactHotspots(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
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

  const handleHotspot = (id: string) => {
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
  }

  if (canvasReady) {
    return (
      <div className={styles.stageSlot} data-testid="world-stage-slot">
        <LazyWorldCanvas {...canvasProps} />
      </div>
    )
  }

  const speakerSide = speaker && !combat ? (speaker.side ?? "left") : null
  const hudHotspots = clampStageHotspots(liftHotspotsAbovePlayHud(hotspots))

  return (
    <div className={styles.stageSlot} data-testid="world-stage-slot" data-stage-fallback="scene-stage">
      <SceneStage
        locationId={locationId}
        locationLabel={locationLabel}
        timeOfDay={timeOfDay}
        weather={weather}
        speaker={speaker}
        hotspots={[]}
        combat={combat}
        onHotspot={handleHotspot}
      />
      {shell
        ? createPortal(
            <div className={compactHotspots ? styles.hudHotspotsCompact : styles.hudHotspots}>
              <HotspotLayer
                hotspots={hudHotspots}
                compact={compactHotspots}
                speakerSide={compactHotspots ? null : speakerSide}
                onHotspot={handleHotspot}
              />
            </div>,
            shell,
          )
        : null}
    </div>
  )
}
