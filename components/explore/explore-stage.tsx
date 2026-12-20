"use client"

import dynamic from "next/dynamic"
import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from "react"
import { defaultHarborLook } from "@/lib/game/harbor-palette"
import { avatarTrackStyle, ExploreAvatar } from "@/components/explore/explore-avatar"
import { ExploreNpcActor } from "@/components/explore/explore-npc-actor"
import { ExploreActionBanner } from "@/components/explore/explore-action-banner"
import { ExplorePlate } from "@/components/explore/explore-plate"
import { ExploreRadialMenu } from "@/components/explore/explore-radial-menu"
import styles from "@/components/explore/explore.module.css"
import { ExploreInventoryBar } from "@/components/explore/inventory/explore-inventory-bar"
import { useExploreEconomyActions } from "@/components/explore/inventory/use-explore-economy-actions"
import { ExploreLootToast } from "@/components/explore/loot/explore-loot-popup"
import type { ActionResult } from "@/lib/game/explore/action-types"
import { isStandAtWalkable } from "@/lib/game/explore/hotspot-target"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { filterHotspotsForView, type ConditionContext } from "@/lib/game/explore/conditions"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS } from "@/lib/game/explore/walk-grid"
import { mobileCameraOffset } from "@/lib/game/explore/explore-camera"
import {
  EXPLORE_REDUCED_MOTION_MS,
  EXPLORE_WALK_SPEED_PX_PER_S,
  findWalkPath,
  pathLengthNorm,
  snapToNearestWalkable,
  type NormPoint,
} from "@/lib/game/explore/path"
import { normalizeTimeOfDay } from "@/lib/art/eldoria-plates"
import type { ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

const ExploreCombatOverlay = dynamic(() => import("./combat/explore-combat-overlay").then((m) => m.ExploreCombatOverlay), {
  loading: () => <div role="status">Loading encounter…</div>,
})

const ExploreShopSheet = dynamic(() => import("./shop/explore-shop-sheet").then((m) => m.ExploreShopSheet), {
  loading: () => <div role="status">Loading shop…</div>,
})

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
  onDmVerbSelect?: (verb: RadialActionVerb, hotspotId: string) => boolean
  interactionDisabled?: boolean
  initialTakenLoot?: string[]
  initialShops?: Record<string, unknown>
  combat?: ExploreCombatPhase | null
  combatBanner?: string
  combatHitChanceLine?: string
  combatRollResult?: { d20: number; total: number; success: boolean; label?: string }
  onCombatPlayerAction?: (action: PlayerAction) => void
  onRequestCombat?: (hotspot: ExploreHotspot) => void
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
  onDmVerbSelect,
  interactionDisabled = false,
  initialTakenLoot,
  initialShops,
  combat = null,
  combatBanner,
  combatHitChanceLine,
  combatRollResult,
  onCombatPlayerAction,
  onRequestCombat,
}: ExploreStageProps) {
  const reducedMotion = useReducedMotion()
  const [spawn] = useState(() => initialPosition ?? scene.spawns.default)
  const position = useRef<NormPoint>(spawn)
  const avatarTrack = useRef<HTMLDivElement>(null)
  const [facing, setFacing] = useState<"left" | "right">("right")
  const [walking, setWalking] = useState(false)
  const [viewMode, setViewMode] = useState<ExploreViewMode>("explore")
  const [dpadVisible, setDpadVisible] = useState(false)
  const cameraFocus = useRef(spawn.x)
  const plateRef = useRef<HTMLDivElement>(null)
  const stackRef = useRef<HTMLDivElement>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const walkTimer = useRef<number | undefined>(undefined)
  const [clientTurn, setClientTurn] = useState(0)
  const [radialHotspot, setRadialHotspot] = useState<ExploreHotspot | null>(null)
  const [banner, setBanner] = useState<{ text: string; tone: "refused" | "hint" | "ok" } | null>(null)
  const [bandSize, setBandSize] = useState<{ width: number; height: number } | null>(null)
  const headingId = useId()

  // Pointer motion affects only the painted layers. Ignore touch before
  // measuring anything, and coalesce high-frequency mouse events per frame.
  useEffect(() => {
    const band = bandRef.current
    const stack = stackRef.current
    if (!band || !stack || reducedMotion || viewMode === "read") return
    const wide = window.matchMedia("(min-width: 640px)")
    let frame: number | undefined
    let x = 0
    let y = 0
    const paint = () => {
      frame = undefined
      const rect = band.getBoundingClientRect()
      if (!rect.width || !rect.height) return
      stack.style.setProperty("--pan-x", `${((x - rect.left) / rect.width - 0.5) * 12}px`)
      stack.style.setProperty("--pan-y", `${((y - rect.top) / rect.height - 0.5) * 8}px`)
    }
    const move = (event: PointerEvent) => {
      if (!wide.matches || event.pointerType === "touch") return
      x = event.clientX
      y = event.clientY
      frame ??= requestAnimationFrame(paint)
    }
    const reset = () => {
      if (frame !== undefined) cancelAnimationFrame(frame)
      frame = undefined
      stack.style.removeProperty("--pan-x")
      stack.style.removeProperty("--pan-y")
    }
    band.addEventListener("pointermove", move, { passive: true })
    band.addEventListener("pointerleave", reset)
    wide.addEventListener("change", reset)
    return () => {
      reset()
      band.removeEventListener("pointermove", move)
      band.removeEventListener("pointerleave", reset)
      wide.removeEventListener("change", reset)
    }
  }, [reducedMotion, viewMode])

  useEffect(() => {
    setWalking(false)
    return () => window.clearTimeout(walkTimer.current)
  }, [scene.locationId, viewMode, combat?.status])

  const ctx = useMemo(() => defaultContext(conditionContext), [conditionContext])

  const economy = useExploreEconomyActions({
    scene,
    sessionId,
    condition: ctx,
    getAvatar: () => position.current,
    clientTurn,
    initialTakenLoot,
    initialShops,
    onClientTurnBump: () => setClientTurn((t) => t + 1),
    onActionResult,
  })

  const hotspots = useMemo(
    () =>
      filterHotspotsForView(scene, ctx).filter((h) => {
        if (h.once && economy.takenLoot.includes(h.id) && (h.type === "loot" || h.type === "container")) return false
        return isStandAtWalkable(scene, h)
      }),
    [scene, ctx, economy.takenLoot],
  )

  const visibleNpcSpawns = useMemo(() => {
    const time = normalizeTimeOfDay(timeOfDay)
    return scene.npcSpawns.filter((spawn) => {
      if (!spawn.schedule) return true
      const slot = spawn.schedule[time]
      return slot !== null && slot !== undefined
    })
  }, [scene.npcSpawns, timeOfDay])

  // React owns the initial placement, pose and menus. Between steps only
  // the sprite and camera move. A second tap starts at the current cell.
  const moveAvatar = useCallback((next: NormPoint, focus: number) => {
    position.current = next
    if (avatarTrack.current) Object.assign(avatarTrack.current.style, avatarTrackStyle(next.x, next.y))
    if (cameraFocus.current !== focus) {
      cameraFocus.current = focus
      plateRef.current?.style.setProperty("--camera-focus", `${focus * 100}%`)
    }
  }, [])

  const walkTo = useCallback(
    (target: NormPoint, hotspotId?: string) => {
      window.clearTimeout(walkTimer.current)
      const avatar = position.current
      const goal = snapToNearestWalkable(scene.walkable, target.x, target.y)
      const path = findWalkPath(scene.walkable, avatar, goal)
      if (!path.length) return
      setFacing(goal.x >= avatar.x ? "right" : "left")
      setWalking(true)

      const bandWidth = bandRef.current?.clientWidth || 390
      const plateWidth = plateRef.current?.clientWidth || bandWidth
      const visibleWidth = Math.min(1, bandWidth / plateWidth)
      const totalNorm = pathLengthNorm([avatar, ...path])
      const durationMs = reducedMotion
        ? EXPLORE_REDUCED_MOTION_MS
        : Math.max(120, (totalNorm * plateWidth) / EXPLORE_WALK_SPEED_PX_PER_S * 1000)

      const steps = reducedMotion ? [path[path.length - 1]!] : path
      const stepMs = steps.length <= 1 ? durationMs : durationMs / steps.length
      plateRef.current?.style.setProperty("--explore-step-ms", `${Math.round(stepMs)}ms`)

      let idx = 0
      const advance = () => {
        const next = steps[idx]
        if (!next) return
        const focus = visibleWidth === 1
          ? next.x
          : mobileCameraOffset(next, cameraFocus.current - visibleWidth / 2, { reducedMotion, visibleWidth }) + visibleWidth / 2
        moveAvatar(next, focus)
        idx += 1
        if (idx < steps.length) {
          walkTimer.current = window.setTimeout(advance, stepMs)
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
    [hotspots, moveAvatar, onArriveAtHotspot, reducedMotion, scene.walkable],
  )

  const runHotspotAction = useCallback(
    async (hotspot: ExploreHotspot, verb: RadialActionVerb, source: "tap" | "radial" = "radial") => {
      setRadialHotspot(null)
      if (interactionDisabled) return
      if (verb === "attack" && hotspot.type === "enemy" && onRequestCombat) {
        onRequestCombat(hotspot)
        return
      }
      if (onDmVerbSelect?.(verb, hotspot.id)) return
      try {
        const result = await economy.onRadialVerb(hotspot, verb)
        if (!result) return
        if (result.refused) {
          setBanner({ text: result.refused.reason, tone: "refused" })
        } else {
          setBanner({ text: result.narrationHint, tone: "hint" })
          for (const effect of result.applied) {
            if (effect.type === "move_avatar") {
              window.clearTimeout(walkTimer.current)
              setWalking(false)
              moveAvatar({ x: effect.x, y: effect.y }, effect.x)
            }
          }
        }
      } catch {
        setBanner({ text: "Something interrupted that action. Try again.", tone: "refused" })
      }
      void source
    },
    [economy, interactionDisabled, moveAvatar, onDmVerbSelect, onRequestCombat],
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
    if (viewMode === "read" || combat?.status === "active") return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    walkTo({ x, y })
  }

  const stepByCell = useCallback(
    (dx: number, dy: number) => {
      walkTo({
        x: position.current.x + dx / EXPLORE_WALK_COLS,
        y: position.current.y + dy / EXPLORE_WALK_ROWS,
      })
    },
    [walkTo],
  )

  const stepFromKeyboard = useEffectEvent(stepByCell)
  useEffect(() => {
    if (composerFocused || viewMode === "read" || combat?.status === "active") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return
      if (event.isComposing) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.matches("input, textarea, select"))) return
      const run = event.shiftKey ? 2 : 1
      switch (event.key) {
        case "ArrowUp":
        case "w":
        case "W":
          event.preventDefault()
          stepFromKeyboard(0, -1 * run)
          break
        case "ArrowDown":
        case "s":
        case "S":
          event.preventDefault()
          stepFromKeyboard(0, 1 * run)
          break
        case "ArrowLeft":
        case "a":
        case "A":
          event.preventDefault()
          stepFromKeyboard(-1 * run, 0)
          break
        case "ArrowRight":
        case "d":
        case "D":
          event.preventDefault()
          stepFromKeyboard(1 * run, 0)
          break
        default:
          break
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [composerFocused, viewMode, combat?.status])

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
      <ExploreInventoryBar goldGp={economy.inventory.goldGp} stacks={economy.inventory.stacks} />

      <div
        ref={bandRef}
        className={styles.sceneBand}
        data-read={viewMode === "read"}
        onPointerDown={(e) => {
          if (viewMode !== "explore") return
          const rect = e.currentTarget.getBoundingClientRect()
          const relY = (e.clientY - rect.top) / rect.height
          const relX = (e.clientX - rect.left) / rect.width
          if (relY > 0.66 && relX < 0.33) setDpadVisible(true)
        }}
      >
        <div className={styles.plateViewport}>
          <div
            ref={plateRef}
            className={styles.plateInner}
            style={{ "--camera-focus": `${spawn.x * 100}%` } as CSSProperties}
          >
            <ExplorePlate ref={stackRef} scene={scene} timeOfDay={timeOfDay} />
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
              ref={avatarTrack}
              x={spawn.x}
              y={spawn.y}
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

        {economy.shopUi ? (
          <ExploreShopSheet
            shopId={economy.shopUi.shopId}
            shopStateRaw={economy.shopStates[economy.shopUi.shopId]}
            goldGp={economy.inventory.goldGp}
            stacks={economy.inventory.stacks}
            mode={economy.shopUi.mode}
            busy={economy.busy}
            onBuy={economy.onShopBuy}
            onSell={economy.onShopSell}
            onClose={() => economy.setShopUi(null)}
          />
        ) : null}

        {economy.lootToast ? <ExploreLootToast message={economy.lootToast} /> : null}

        {combat && combat.status === "active" && onCombatPlayerAction ? (
          <ExploreCombatOverlay
            combat={combat}
            banner={combatBanner}
            hitChanceLine={combatHitChanceLine}
            rollResult={
              combatRollResult
                ? {
                    d20: combatRollResult.d20,
                    total: combatRollResult.total,
                    success: combatRollResult.success,
                  }
                : undefined
            }
            sessionId={sessionId ?? "explore-session"}
            clientTurn={clientTurn}
            onPlayerAction={onCombatPlayerAction}
          />
        ) : null}

        <div
          className={styles.dpad}
          data-visible={dpadVisible && combat?.status !== "active" ? "true" : "false"}
          aria-label="Movement pad"
        >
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