"use client"

import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { defaultHarborLook } from "@/components/character/harbor-sprite"
import { ExploreAvatar } from "@/components/explore/explore-avatar"
import { ExploreNpcActor } from "@/components/explore/explore-npc-actor"
import { ExploreActionBanner } from "@/components/explore/explore-action-banner"
import { ExplorePlate } from "@/components/explore/explore-plate"
import { ExploreRadialMenu } from "@/components/explore/explore-radial-menu"
import styles from "@/components/explore/explore.module.css"
import { makeHotspotPlayerAction, submitExplorePlayerAction } from "@/lib/game/explore/action-client"
import type { ActionResult } from "@/lib/game/explore/action-types"
import { hotspotTargetKind, isStandAtWalkable } from "@/lib/game/explore/hotspot-target"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { filterHotspotsForView, type ConditionContext } from "@/lib/game/explore/conditions"
import { mobileCameraOffset } from "@/lib/game/explore/explore-camera"
import { MOBILE_VISIBLE_PLATE_WIDTH } from "@/lib/game/explore/plate-space"
import {
  EXPLORE_REDUCED_MOTION_MS,
  EXPLORE_WALK_SPEED_PX_PER_S,
  findWalkPath,
  pathLengthNorm,
  snapToNearestWalkable,
  type NormPoint,
} from "@/lib/game/explore/path"
import { normalizeTimeOfDay } from "@/lib/art/eldoria-plates"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export type ExploreViewMode = "explore" | "read"

export type ExploreStageProps = {
  scene: ExploreScene
  timeOfDay?: string
  initialPosition?: NormPoint
  harborLook?: string
  ancestry?: string
  composerFocused?: boolean
  conditionContext?: Partial<ConditionContext>
  className?: string
  sessionId?: string
  onArriveAtHotspot?: (hotspotId: string) => void
  onActionResult?: (result: ActionResult) => void
}

function defaultContext(partial?: Partial<ConditionContext>): ConditionContext {
  return {
    time: "afternoon",
    allowMature: true,
    questFlags: {},
    inventoryItemIds: new Set(),
    bondStages: {},
    ...partial,
  }
}

export function ExploreStage({
  scene,
  timeOfDay = "afternoon",
  initialPosition,
  harborLook = defaultHarborLook,
  ancestry,
  composerFocused = false,
  conditionContext,
  className,
  sessionId = "explore-dev-preview",
  onArriveAtHotspot,
  onActionResult,
}: ExploreStageProps) {
  const reducedMotion = useReducedMotion()
  const spawn = initialPosition ?? scene.spawns.default
  const [avatar, setAvatar] = useState<NormPoint>(spawn)
  const [facing, setFacing] = useState<"left" | "right">("right")
  const [walking, setWalking] = useState(false)
  const [viewMode, setViewMode] = useState<ExploreViewMode>("explore")
  const [dpadVisible, setDpadVisible] = useState(false)
  const [cameraNorm, setCameraNorm] = useState(0)
  const [pointer, setPointer] = useState<NormPoint | null>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const walkToken = useRef(0)
  const actionInFlight = useRef(false)
  const lastActionId = useRef<string | null>(null)
  const [clientTurn, setClientTurn] = useState(0)
  const [takenLoot, setTakenLoot] = useState<string[]>([])
  const [radialHotspot, setRadialHotspot] = useState<ExploreHotspot | null>(null)
  const [banner, setBanner] = useState<{ text: string; tone: "refused" | "hint" | "ok" } | null>(null)
  const [bandSize, setBandSize] = useState<{ width: number; height: number } | null>(null)
  const headingId = useId()

  const isMobile =
    typeof window !== "undefined" ? window.matchMedia("(max-width: 639px)").matches : false
  const [mobileLayout, setMobileLayout] = useState(isMobile)
  useEffect(() => {
    const mq = window.matchMedia("(max-width: 639px)")
    const update = () => setMobileLayout(mq.matches)
    update()
    mq.addEventListener("change", update)
    return () => mq.removeEventListener("change", update)
  }, [])

  const ctx = useMemo(() => defaultContext(conditionContext), [conditionContext])
  const hotspots = useMemo(
    () =>
      filterHotspotsForView(scene, ctx).filter((h) => {
        if (h.once && takenLoot.includes(h.id) && (h.type === "loot" || h.type === "container")) return false
        return isStandAtWalkable(scene, h)
      }),
    [scene, ctx, takenLoot],
  )

  const visibleNpcSpawns = useMemo(() => {
    const time = normalizeTimeOfDay(timeOfDay)
    return scene.npcSpawns.filter((spawn) => {
      if (!spawn.schedule) return true
      const slot = spawn.schedule[time]
      return slot !== null && slot !== undefined
    })
  }, [scene.npcSpawns, timeOfDay])

  const walkTo = useCallback(
    (target: NormPoint, hotspotId?: string) => {
      const token = ++walkToken.current
      const goal = snapToNearestWalkable(scene.walkable, target.x, target.y)
      const path = findWalkPath(scene.walkable, avatar, goal)
      if (!path.length) return
      setFacing(goal.x >= avatar.x ? "right" : "left")
      setWalking(true)

      const plateWidth = bandRef.current?.clientWidth ?? 390
      const totalNorm = pathLengthNorm([avatar, ...path])
      const durationMs = reducedMotion
        ? EXPLORE_REDUCED_MOTION_MS
        : Math.max(120, (totalNorm * plateWidth) / EXPLORE_WALK_SPEED_PX_PER_S * 1000)

      const steps = reducedMotion ? [path[path.length - 1]!] : path
      const stepMs = steps.length <= 1 ? durationMs : durationMs / steps.length
      document.documentElement.style.setProperty("--explore-step-ms", `${Math.round(stepMs)}ms`)

      let idx = 0
      const advance = () => {
        if (walkToken.current !== token) return
        const next = steps[idx]
        if (!next) return
        setAvatar(next)
        if (mobileLayout) {
          setCameraNorm((prev) =>
            mobileCameraOffset(next, prev, { reducedMotion: reducedMotion }),
          )
        }
        idx += 1
        if (idx < steps.length) {
          window.setTimeout(advance, stepMs)
        } else {
          setWalking(false)
          if (hotspotId) {
            onArriveAtHotspot?.(hotspotId)
            const hs = hotspots.find((h) => h.id === hotspotId)
            if (hs && bandRef.current) {
              setBandSize({ width: bandRef.current.clientWidth, height: bandRef.current.clientHeight })
              setRadialHotspot(hs)
            }
          }
        }
      }
      advance()
    },
    [hotspots, mobileLayout, onArriveAtHotspot, reducedMotion, scene.walkable],
  )

  const runHotspotAction = useCallback(
    async (hotspot: ExploreHotspot, verb: RadialActionVerb, source: "tap" | "radial" = "radial") => {
      if (actionInFlight.current) return
      const actionId = crypto.randomUUID()
      if (lastActionId.current === actionId) return
      actionInFlight.current = true
      lastActionId.current = actionId
      setRadialHotspot(null)

      const action = makeHotspotPlayerAction({
        sessionId,
        source,
        verb,
        hotspotId: hotspot.id,
        kind: hotspotTargetKind(hotspot),
        clientTurn,
      })
      action.id = actionId

      try {
        const result = await submitExplorePlayerAction({
          action,
          locationId: scene.locationId,
          exploreState: { takenLoot, pos: { [scene.locationId]: { x: avatar.x, y: avatar.y } } },
          conditionContext: {
            time: ctx.time,
            allowMature: ctx.allowMature,
            questFlags: ctx.questFlags,
          },
        })
        onActionResult?.(result)
        if (result.refused) {
          setBanner({ text: result.refused.reason, tone: "refused" })
        } else {
          setBanner({ text: result.narrationHint, tone: "hint" })
          for (const effect of result.applied) {
            if (effect.type === "mark_loot_taken") {
              setTakenLoot((prev) => (prev.includes(effect.hotspotId) ? prev : [...prev, effect.hotspotId]))
            }
            if (effect.type === "move_avatar") {
              setAvatar({ x: effect.x, y: effect.y })
            }
          }
          setClientTurn((t) => t + 1)
        }
      } catch {
        setBanner({ text: "Something interrupted that action. Try again.", tone: "refused" })
      } finally {
        actionInFlight.current = false
      }
    },
    [avatar.x, avatar.y, clientTurn, ctx, onActionResult, scene.locationId, sessionId, takenLoot],
  )

  const engageHotspot = useCallback(
    (hotspot: ExploreHotspot) => {
      if (!isStandAtWalkable(scene, hotspot)) {
        setBanner({ text: "You cannot reach that from here.", tone: "refused" })
        return
      }
      setRadialHotspot(null)
      walkTo(hotspot.standAt, hotspot.id)
    },
    [scene, walkTo],
  )

  const handlePlateClick = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (viewMode === "read") return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    walkTo({ x, y })
  }

  const stepByCell = useCallback(
    (dx: number, dy: number) => {
      const cellX = 1 / 32
      const cellY = 1 / 18
      walkTo({
        x: avatar.x + dx * cellX,
        y: avatar.y + dy * cellY,
      })
    },
    [avatar.x, avatar.y, walkTo],
  )

  useEffect(() => {
    if (composerFocused || viewMode === "read") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.isComposing) return
      const run = event.shiftKey ? 2 : 1
      switch (event.key) {
        case "ArrowUp":
        case "w":
        case "W":
          event.preventDefault()
          stepByCell(0, -1 * run)
          break
        case "ArrowDown":
        case "s":
        case "S":
          event.preventDefault()
          stepByCell(0, 1 * run)
          break
        case "ArrowLeft":
        case "a":
        case "A":
          event.preventDefault()
          stepByCell(-1 * run, 0)
          break
        case "ArrowRight":
        case "d":
        case "D":
          event.preventDefault()
          stepByCell(1 * run, 0)
          break
        default:
          break
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [composerFocused, stepByCell, viewMode])

  const parallax =
    !mobileLayout && pointer && !reducedMotion
      ? { x: (pointer.x - 0.5) * 12, y: (pointer.y - 0.5) * 8 }
      : undefined

  const cameraTransform =
    mobileLayout && viewMode === "explore"
      ? `translateX(${-cameraNorm * ((1 / MOBILE_VISIBLE_PLATE_WIDTH - 1) * 100)}%)`
      : undefined

  return (
    <section
      className={cn(styles.exploreStage, className)}
      aria-labelledby={headingId}
      data-view-mode={viewMode}
    >
      <header className={styles.sceneHeader}>
        <h2 id={headingId} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>
          {scene.locationId.replace(/^loc-/, "").replace(/-/g, " ")}
        </h2>
        <div className={styles.viewToggle} role="tablist" aria-label="Scene view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "explore"}
            data-active={viewMode === "explore"}
            onClick={() => setViewMode("explore")}
          >
            Explore
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "read"}
            data-active={viewMode === "read"}
            onClick={() => setViewMode("read")}
          >
            Read
          </button>
        </div>
      </header>

      {banner ? <ExploreActionBanner message={banner.text} tone={banner.tone} /> : null}

      <div
        ref={bandRef}
        className={styles.sceneBand}
        data-read={viewMode === "read"}
        onPointerMove={(e) => {
          const rect = e.currentTarget.getBoundingClientRect()
          setPointer({
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          })
        }}
        onPointerDown={(e) => {
          if (viewMode !== "explore") return
          const rect = e.currentTarget.getBoundingClientRect()
          const relY = (e.clientY - rect.top) / rect.height
          const relX = (e.clientX - rect.left) / rect.width
          if (relY > 0.66 && relX < 0.33) setDpadVisible(true)
        }}
        style={{ "--explore-visible-fraction": MOBILE_VISIBLE_PLATE_WIDTH } as CSSProperties}
      >
        <div className={styles.plateViewport} data-mobile={mobileLayout}>
          <div className={styles.plateInner} style={{ transform: cameraTransform }}>
            <ExplorePlate scene={scene} timeOfDay={timeOfDay} parallax={parallax} />
            <button type="button" className={styles.walkPlane} aria-label="Walk in scene" onClick={handlePlateClick} />
            {visibleNpcSpawns.map((spawn) => (
              <ExploreNpcActor
                key={spawn.npcId}
                npcId={spawn.npcId}
                x={spawn.at.x}
                y={spawn.at.y}
                facing={spawn.facing}
              />
            ))}
            {hotspots.map((hotspot) => (
              <button
                key={hotspot.id}
                type="button"
                className={styles.hotspotButton}
                style={{ left: `${hotspot.standAt.x * 100}%`, top: `${hotspot.standAt.y * 100}%` }}
                aria-label={`${hotspot.label}, ${hotspot.type}`}
                onClick={(e) => {
                  e.stopPropagation()
                  engageHotspot(hotspot)
                }}
                onContextMenu={(e) => {
                  e.preventDefault()
                  if (bandRef.current) {
                    setBandSize({ width: bandRef.current.clientWidth, height: bandRef.current.clientHeight })
                    setRadialHotspot(hotspot)
                  }
                }}
              />
            ))}
            <ExploreAvatar
              x={avatar.x}
              y={avatar.y}
              facing={facing}
              walking={walking}
              reducedMotion={reducedMotion}
              look={harborLook}
              ancestry={ancestry}
            />
          </div>
        </div>

        {radialHotspot && bandSize ? (
          <ExploreRadialMenu
            hotspot={radialHotspot}
            anchorNorm={radialHotspot.standAt}
            bandSize={bandSize}
            onSelect={(verb) => void runHotspotAction(radialHotspot, verb)}
            onClose={() => setRadialHotspot(null)}
          />
        ) : null}

        <div className={styles.dpad} data-visible={dpadVisible ? "true" : "false"} aria-label="Movement pad">
          <span />
          <button type="button" className={styles.dpadButton} aria-label="Walk up" onClick={() => stepByCell(0, -1)}>
            ↑
          </button>
          <span />
          <button type="button" className={styles.dpadButton} aria-label="Walk left" onClick={() => stepByCell(-1, 0)}>
            ←
          </button>
          <button type="button" className={styles.dpadButton} aria-label="Walk down" onClick={() => stepByCell(0, 1)}>
            ↓
          </button>
          <button type="button" className={styles.dpadButton} aria-label="Walk right" onClick={() => stepByCell(1, 0)}>
            →
          </button>
        </div>
      </div>

      {viewMode === "read" ? (
        <div className={styles.readPanel}>
          <h2>Read view</h2>
          <p>Text-first layout placeholder. Scene actions still use the same hotspots when you switch back to Explore.</p>
        </div>
      ) : null}
    </section>
  )
}