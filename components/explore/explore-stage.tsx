"use client"

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type MouseEvent,
} from "react"
import { DoorOpen, Gem, MessageCircle, Move, Package, Search, ShoppingBag, Swords, X } from "lucide-react"
import { defaultHarborLook } from "@/components/character/harbor-sprite"
import { ExploreAvatar } from "@/components/explore/explore-avatar"
import { ExploreNpcActor } from "@/components/explore/explore-npc-actor"
import { ExploreActionBanner } from "@/components/explore/explore-action-banner"
import { ExplorePlate } from "@/components/explore/explore-plate"
import { ExploreRadialMenu } from "@/components/explore/explore-radial-menu"
import styles from "@/components/explore/explore.module.css"
import { ExploreInventoryBar } from "@/components/explore/inventory/explore-inventory-bar"
import { useExploreEconomyActions } from "@/components/explore/inventory/use-explore-economy-actions"
import { ExploreLootToast } from "@/components/explore/loot/explore-loot-popup"
import { ExploreShopSheet } from "@/components/explore/shop/explore-shop-sheet"
import type { ActionResult } from "@/lib/game/explore/action-types"
import { isStandAtWalkable } from "@/lib/game/explore/hotspot-target"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import {
  EXPLORE_WALK_COLS,
  EXPLORE_WALK_ROWS,
  type ExploreHotspot,
  type ExploreScene,
  type PlayerAction,
} from "@/lib/game/explore/schema"
import { filterHotspotsForView, type ConditionContext } from "@/lib/game/explore/conditions"
import { mobileCameraOffset } from "@/lib/game/explore/explore-camera"
import { PLATE_ASPECT } from "@/lib/game/explore/plate-space"
import {
  EXPLORE_WALK_SPEED_PX_PER_S,
  findWalkPath,
  pathLengthNorm,
  snapToNearestWalkable,
  type NormPoint,
} from "@/lib/game/explore/path"
import { normalizeTimeOfDay } from "@/lib/art/eldoria-plates"
import { ExploreCombatOverlay } from "@/components/explore/combat/explore-combat-overlay"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

export type ExploreViewMode = "explore" | "read"

const markerIcons = {
  door: DoorOpen,
  object: Search,
  npc: MessageCircle,
  loot: Gem,
  container: Package,
  shop: ShoppingBag,
  enemy: Swords,
}

// Match .hotspotButton and keep a clear space around the movement toggle.
const TARGET_SIZE = 44
const RADIUS = TARGET_SIZE / 2
const PAD_CLEARANCE = 8 + TARGET_SIZE + RADIUS

// The Read list includes crowded and off-camera targets.
function sceneMarkers(
  hotspots: ExploreHotspot[],
  { width, height }: { width: number; height: number },
  plateWidth: number,
  offset: number,
) {
  const markers: { hotspot: ExploreHotspot; x: number; y: number }[] = []
  for (const hotspot of hotspots) {
    const shape = hotspot.shape
    const x = (shape.x + (shape.kind === "rect" ? shape.w / 2 : 0) - offset) * plateWidth
    const y = (shape.y + (shape.kind === "rect" ? shape.h / 2 : 0)) * height
    if (x < RADIUS || y < RADIUS || x > width - RADIUS || y > height - RADIUS) continue
    if (x > width - PAD_CLEARANCE && y > height - PAD_CLEARANCE) continue
    if (markers.some((other) => Math.abs(other.x - x) < TARGET_SIZE && Math.abs(other.y - y) < TARGET_SIZE)) continue
    markers.push({ hotspot, x, y })
  }
  return markers
}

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
  onArriveAtHotspot?: (hotspotId: string, avatar: NormPoint) => void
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
  const spawn = initialPosition ?? scene.spawns.default
  const [avatar, setAvatar] = useState<NormPoint>(spawn)
  const [facing, setFacing] = useState<"left" | "right">("right")
  const [walking, setWalking] = useState(false)
  const [viewMode, setViewMode] = useState<ExploreViewMode>("explore")
  const [dpadVisible, setDpadVisible] = useState(false)
  const [cameraLeft, setCameraLeft] = useState<number | null>(null)
  const cameraNorm = cameraLeft ?? 0
  const [pointer, setPointer] = useState<NormPoint | null>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const plateRef = useRef<HTMLDivElement>(null)
  const walkTimer = useRef<number | undefined>(undefined)
  const [clientTurn, setClientTurn] = useState(0)
  const [radialHotspot, setRadialHotspot] = useState<ExploreHotspot | null>(null)
  const [banner, setBanner] = useState<{ text: string; tone: "refused" | "hint" | "ok" } | null>(null)
  const [bandSize, setBandSize] = useState({ width: 0, height: 0 })
  const headingId = useId()
  const plateWidth = Math.max(bandSize.width, bandSize.height * PLATE_ASPECT)
  const visibleWidth = plateWidth ? bandSize.width / plateWidth : 1

  // The composer, reader and safe areas all change how much of the art is visible.
  useLayoutEffect(() => {
    const band = bandRef.current!
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect
      if (width && height) setBandSize({ width, height })
    })
    observer.observe(band)
    return () => observer.disconnect()
  }, [])

  useLayoutEffect(() => {
    if (!plateWidth) return
    // CSS interpolates the camera and avatar over the same step.
    setCameraLeft((left) =>
      mobileCameraOffset(avatar, left ?? avatar.x - visibleWidth / 2, { visibleWidth, reducedMotion, lerp: 1 }),
    )
  }, [avatar, plateWidth, reducedMotion, visibleWidth])

  const ctx = useMemo(() => defaultContext(conditionContext), [conditionContext])

  const economy = useExploreEconomyActions({
    scene,
    sessionId,
    condition: ctx,
    avatar,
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

  const blocked = interactionDisabled || !!economy.shopUi || combat?.status === "active"
  const canWalk = !blocked && !radialHotspot && viewMode === "explore"

  useEffect(() => {
    if (canWalk) return () => window.clearTimeout(walkTimer.current)
    setWalking(false)
  }, [canWalk])

  const walkTo = useCallback(
    (target: NormPoint, hotspotId?: string) => {
      window.clearTimeout(walkTimer.current)
      const goal = snapToNearestWalkable(scene.walkable, target.x, target.y)
      const path = findWalkPath(scene.walkable, avatar, goal)
      if (!path.length) return
      setFacing(goal.x >= avatar.x ? "right" : "left")
      setWalking(!reducedMotion)

      const totalNorm = pathLengthNorm([avatar, ...path])
      const durationMs = reducedMotion
        ? 0
        : Math.max(120, (totalNorm * plateWidth) / EXPLORE_WALK_SPEED_PX_PER_S * 1000)

      const steps = reducedMotion ? [path[path.length - 1]!] : path
      const stepMs = steps.length <= 1 ? durationMs : durationMs / steps.length
      bandRef.current?.style.setProperty("--explore-step-ms", `${Math.round(stepMs)}ms`)

      let idx = 0
      const advance = () => {
        if (idx < steps.length) {
          setAvatar(steps[idx++])
          if (stepMs) {
            walkTimer.current = window.setTimeout(advance, stepMs)
            return
          }
        }
        setWalking(false)
        if (hotspotId) {
          onArriveAtHotspot?.(hotspotId, steps[steps.length - 1])
          setRadialHotspot(hotspots.find((h) => h.id === hotspotId) ?? null)
        }
      }
      advance()
    },
    [avatar, hotspots, onArriveAtHotspot, plateWidth, reducedMotion, scene.walkable],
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
              setAvatar({ x: effect.x, y: effect.y })
            }
          }
        }
      } catch {
        setBanner({ text: "Something interrupted that action. Try again.", tone: "refused" })
      }
      void source
    },
    [economy, interactionDisabled, onDmVerbSelect, onRequestCombat],
  )

  const engageHotspot = useCallback(
    (hotspot: ExploreHotspot) => {
      if (!isStandAtWalkable(scene, hotspot)) {
        setBanner({ text: "You cannot reach that from here.", tone: "refused" })
        return
      }
      setViewMode("explore")
      walkTo(hotspot.standAt, hotspot.id)
    },
    [scene, walkTo],
  )

  const handlePlateClick = (event: MouseEvent<HTMLButtonElement>) => {
    if (!canWalk || !plateRef.current) return
    const rect = plateRef.current.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    walkTo({ x, y })
  }

  const stepByCell = useCallback(
    (dx: number, dy: number) => {
      walkTo({
        x: avatar.x + dx / EXPLORE_WALK_COLS,
        y: avatar.y + dy / EXPLORE_WALK_ROWS,
      })
    },
    [avatar.x, avatar.y, walkTo],
  )

  useEffect(() => {
    if (composerFocused || !canWalk) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.metaKey || event.ctrlKey || event.altKey) return
      const target = event.target
      if (target instanceof HTMLElement && (target.isContentEditable || target.closest("input, textarea, select, [role=dialog]"))) return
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
  }, [canWalk, composerFocused, stepByCell])

  const parallax =
    visibleWidth === 1 && pointer && !reducedMotion
      ? { x: (pointer.x - 0.5) * 12, y: (pointer.y - 0.5) * 8 }
      : undefined

  const markers = sceneMarkers(hotspots, bandSize, plateWidth, cameraNorm)
  const changeView = (view: ExploreViewMode) => {
    setRadialHotspot(null)
    setDpadVisible(false)
    setViewMode(view)
  }

  return (
    <section
      className={cn(styles.exploreStage, className)}
      aria-labelledby={headingId}
      data-view-mode={viewMode}
    >
      <header className={styles.sceneHeader}>
        <h2 id={headingId} className="sr-only">
          {scene.locationId.replace(/^loc-/, "").replace(/-/g, " ")}
        </h2>
        <div className={styles.viewToggle} role="tablist" aria-label="Scene view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "explore"}
            data-active={viewMode === "explore"}
            onClick={() => changeView("explore")}
          >
            Explore
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "read"}
            data-active={viewMode === "read"}
            disabled={blocked}
            onClick={() => changeView("read")}
          >
            Read
          </button>
        </div>
        <ExploreInventoryBar goldGp={economy.inventory.goldGp} stacks={economy.inventory.stacks} />
      </header>

      {banner ? <ExploreActionBanner message={banner.text} tone={banner.tone} /> : null}

      <div
        ref={bandRef}
        className={styles.sceneBand}
        data-walking={walking}
        onPointerMove={(e) => {
          if (e.pointerType !== "mouse" || reducedMotion || visibleWidth < 1 || !canWalk) return
          const rect = e.currentTarget.getBoundingClientRect()
          setPointer({
            x: (e.clientX - rect.left) / rect.width,
            y: (e.clientY - rect.top) / rect.height,
          })
        }}
      >
        {viewMode === "read" && (
          <div className={styles.readPanel}>
            {hotspots.map((hotspot) => {
              const Icon = markerIcons[hotspot.type]
              return (
                <button key={hotspot.id} type="button" disabled={blocked} onClick={() => engageHotspot(hotspot)}>
                  <Icon size={18} aria-hidden />
                  {hotspot.label}
                </button>
              )
            })}
            {!hotspots.length && <p>Nothing nearby to interact with.</p>}
          </div>
        )}
        <div className={styles.plateViewport} aria-hidden={viewMode === "read"}>
          <div
            ref={plateRef}
            className={styles.plateInner}
            style={{ width: plateWidth || "100%", transform: `translateX(${-cameraNorm * 100}%)` }}
          >
            <ExplorePlate scene={scene} timeOfDay={timeOfDay} parallax={parallax} />
            {visibleNpcSpawns.map((spawn) => (
              <ExploreNpcActor
                key={spawn.npcId}
                npcId={spawn.npcId}
                x={spawn.at.x}
                y={spawn.at.y}
                facing={spawn.facing}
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
          {canWalk && (
            <button type="button" className={styles.walkPlane} aria-label="Walk in scene" onClick={handlePlateClick} />
          )}
          {canWalk && !dpadVisible && markers.map(({ hotspot, x, y }) => {
            const Icon = markerIcons[hotspot.type]
            return (
              <button
                key={hotspot.id}
                type="button"
                className={styles.hotspotButton}
                style={{ left: x, top: y }}
                title={hotspot.label}
                aria-label={`${hotspot.label}, ${hotspot.type}`}
                aria-haspopup="menu"
                onClick={() => engageHotspot(hotspot)}
                onContextMenu={(e) => {
                  e.preventDefault()
                  setRadialHotspot(hotspot)
                }}
              >
                <Icon size={17} aria-hidden />
              </button>
            )
          })}
        </div>

        {radialHotspot && !blocked ? (
          <ExploreRadialMenu
            hotspot={radialHotspot}
            anchorNorm={{ x: (radialHotspot.standAt.x - cameraNorm) / visibleWidth, y: radialHotspot.standAt.y }}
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

        {canWalk && (
          <button
            type="button"
            aria-label="Movement pad"
            aria-expanded={dpadVisible}
            className={cn(styles.dpadButton, styles.padToggle)}
            onClick={() => setDpadVisible((visible) => !visible)}
          >
            {dpadVisible ? <X size={20} aria-hidden /> : <Move size={20} aria-hidden />}
          </button>
        )}
        {canWalk && dpadVisible && (
          <div className={styles.dpad} role="group" aria-label="Walk">
            <button type="button" className={styles.dpadButton} aria-label="Walk up" onClick={() => stepByCell(0, -1)}>
              ↑
            </button>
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
        )}
      </div>
    </section>
  )
}
