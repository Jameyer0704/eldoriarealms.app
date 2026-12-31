"use client"

import dynamic from "next/dynamic"
import { useEffect, useMemo, useState } from "react"
import { createPortal } from "react-dom"
import { HotspotLayer } from "@/components/stage/hotspot-layer"
import { SceneStage } from "@/components/stage/scene-stage"
import type { SceneStageCombat, SceneStageSpeaker } from "@/components/stage/types"
import { clampStageHotspots, type StageHotspotInput } from "@/lib/art/stage-hotspots"
import { interactTargetFromStageId } from "@/lib/game/play/world-interact"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { liftHotspotsAbovePlayHud, type StageTalkTarget } from "@/lib/game/play/stage-model"
import { useLiveCombat3d } from "@/hooks/use-live-combat3d"
import type {
  CombatActionRequest,
  CombatEncounter,
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import type {
  ActorSpec,
  Exit,
  InteractTarget,
  LevelDef,
  TimeOfDay,
  Weather,
} from "@/lib/world3d/types"
import type { WorldCanvasEngineProps } from "@/components/world3d/world-canvas-props"
import styles from "./play.module.css"

const LazyWorldCanvas = dynamic(
  () => import("@/components/world3d/world-canvas").then((mod) => ({ default: mod.WorldCanvas })),
  { ssr: false },
)

const LazyCombatCanvas = dynamic(
  () =>
    import("@/components/world3d-combat/combat-world-canvas").then((mod) => ({
      default: mod.CombatWorldCanvas,
    })),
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
  combatEncounter,
  combatSnapshot,
  combatInventory,
  combatSpells,
  playerClass,
  onInteract,
  onExit,
  onHotspot,
  onCombatAction,
  onStartCombat,
  canStartCombat,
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
  combatEncounter?: CombatEncounter | null
  combatSnapshot?: CombatPlayerSnapshot | null
  combatInventory?: CombatGearItem[]
  combatSpells?: CombatSpellOption[]
  playerClass?: string | null
  onInteract: (target: InteractTarget) => void
  onExit: (exit: Exit) => void
  onHotspot: (id: string) => void
  onCombatAction?: (action: CombatActionRequest) => void
  onStartCombat?: () => void
  canStartCombat?: boolean
}) {
  const [canvasReady, setCanvasReady] = useState(false)
  const [stageReady, setStageReady] = useState(false)
  const [shell, setShell] = useState<HTMLElement | null>(null)
  const [compactHotspots, setCompactHotspots] = useState(false)
  const inCombatView = Boolean(combatEncounter && combatSnapshot)

  const liveCombat = useLiveCombat3d({
    encounter: inCombatView ? combatEncounter ?? null : null,
    player:
      combatSnapshot ?? {
        id: "player",
        name: "Hero",
        characterClass: playerClass ?? "fighter",
        level: 1,
        hp: 1,
        maxHp: 1,
        storedAc: 10,
        strength: 10,
        dexterity: 10,
        constitution: 10,
        intelligence: 10,
        wisdom: 10,
        charisma: 10,
        spellSlots: {},
        spellSlotsMax: {},
        gold: 0,
        xp: 0,
      },
    inventory: combatInventory ?? [],
    spells: combatSpells ?? [],
    onAction: (action) => onCombatAction?.(action),
  })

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
    setStageReady(false)
  }, [level.locationId, inCombatView])

  useEffect(() => {
    setShell(document.querySelector<HTMLElement>('[data-testid="game-shell"]'))
    const media = window.matchMedia("(max-width: 639px)")
    const update = () => setCompactHotspots(media.matches)
    update()
    media.addEventListener("change", update)
    return () => media.removeEventListener("change", update)
  }, [])

  const canvasProps: WorldCanvasEngineProps = {
    level,
    actors,
    timeOfDay: worldTimeOfDay,
    weather: worldWeather,
    combat: liveCombat.state ?? combat ?? undefined,
    onInteract,
    onExit,
    onReady: () => setStageReady(true),
    showPerfHud: false,
    hudSafeFrame: true,
    className: styles.worldCanvas,
  }

  const enemyIds = useMemo(() => {
    const map: Record<string, string | undefined> = {}
    for (const fighter of combatEncounter?.fighters ?? []) {
      map[fighter.id] = fighter.enemyId
    }
    return map
  }, [combatEncounter])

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

  if (canvasReady && inCombatView && liveCombat.state) {
    return (
      <div
        className={styles.stageSlot}
        data-testid="world-stage-slot"
        data-world-canvas=""
      >
        <div data-testid="world-canvas" className={styles.worldCanvas}>
          <LazyCombatCanvas
            key={combatEncounter?.id ?? "combat"}
            state={liveCombat.state}
            playerClass={playerClass}
            enemyIds={enemyIds}
            onSelectUnit={liveCombat.selectUnit}
            onReady={() => setStageReady(true)}
          />
        </div>
        {stageReady ? <span data-testid="stage-ready" hidden /> : <p className={styles.stageLoading}>Setting the field</p>}
      </div>
    )
  }

  if (canvasReady) {
    return (
      <div className={styles.stageSlot} data-testid="world-stage-slot">
        <div data-testid="world-canvas" className={styles.worldCanvas}>
          <LazyWorldCanvas key={level.locationId} {...canvasProps} />
        </div>
        {canStartCombat ? (
          <button type="button" className={styles.engage} data-testid="combat-action-start" onClick={onStartCombat}>
            Engage
          </button>
        ) : null}
        {stageReady ? <span data-testid="stage-ready" hidden /> : <p className={styles.stageLoading}>Opening the quay</p>}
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
