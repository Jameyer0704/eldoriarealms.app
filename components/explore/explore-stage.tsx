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
import type { ExploreSpriteFacing } from "@/components/explore/explore-sprite"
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
import { resolveExploreStart } from "@/lib/game/explore/start-clearance"
import {
  radialActionLabel,
  radialActionsForHotspot,
  type RadialActionVerb,
} from "@/lib/game/explore/radial-actions"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import { evaluateCondition, filterHotspotsForView, type ConditionContext } from "@/lib/game/explore/conditions"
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
import { locationById, resolveLocationId } from "@/lib/game/locations"
import type { ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import { ExploreCombatOverlay } from "@/components/explore/combat/explore-combat-overlay"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { movementKeysBlocked } from "@/lib/game/typing-target"
import { cn } from "@/lib/utils"

export type ExploreViewMode = "explore" | "read"

function eventElement(target: EventTarget | null): Element | null {
  if (!target) return null
  if (target instanceof Element) return target
  if (target instanceof Node) return target.parentElement
  return null
}

function isExploreTypingTarget(target: EventTarget | null): boolean {
  const el = eventElement(target)
  if (!el) return false
  const tag = el.tagName
  if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return true
  if (el instanceof HTMLElement && el.isContentEditable) return true
  if (el.closest("[contenteditable]:not([contenteditable='false'])")) return true
  if (el.closest("[data-no-world-keys]")) return true
  return false
}

/** Skip classic-board movement keys while typing, composing, or holding Meta/Ctrl/Alt. Shift is the run modifier. */
export function shouldIgnoreExploreWorldKeys(event: KeyboardEvent): boolean {
  if (event.metaKey || event.ctrlKey || event.altKey) return true
  if (event.isComposing || event.keyCode === 229) return true
  if (typeof document !== "undefined" && isExploreTypingTarget(document.activeElement)) return true
  return isExploreTypingTarget(event.target)
}

export type ExploreStageProps = {
  scene: ExploreScene
  timeOfDay?: string
  initialPosition?: NormPoint
  harborLook?: string
  ancestry?: string
  composerFocused?: boolean
  playerGold?: number
  conditionContext?: Partial<ConditionContext>
  className?: string
  sessionId?: string
  onArriveAtHotspot?: (hotspotId: string, position: NormPoint) => void
  onActionResult?: (result: ActionResult) => void
  onTravel?: (
    exit: ExploreScene["exits"][number],
    actionId: string,
    departure: NormPoint,
  ) => void | Promise<void>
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
  onViewModeChange?: (mode: ExploreViewMode) => void
  viewMode?: ExploreViewMode
  hideSceneChrome?: boolean
}

function defaultContext(timeOfDay: string, partial?: Partial<ConditionContext>): ConditionContext {
  return {
    time: normalizeTimeOfDay(timeOfDay),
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
  playerGold,
  conditionContext,
  className,
  sessionId = "explore-dev-preview",
  onArriveAtHotspot,
  onActionResult,
  onTravel,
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
  onViewModeChange,
  viewMode: viewModeProp,
  hideSceneChrome = false,
}: ExploreStageProps) {
  const reducedMotion = useReducedMotion()
  const requestedStart = initialPosition ?? scene.spawns.default
  const spawn =
    !initialPosition && scene.locationId === "loc-harbor-docks"
      ? resolveExploreStart(scene, requestedStart)
      : requestedStart
  const [avatar, setAvatar] = useState<NormPoint>(spawn)
  const [facing, setFacing] = useState<ExploreSpriteFacing>("right")
  const [walking, setWalking] = useState(false)
  const [uncontrolledViewMode, setViewMode] = useState<ExploreViewMode>("explore")
  const viewMode = viewModeProp ?? uncontrolledViewMode
  const chooseViewMode = (mode: ExploreViewMode) => {
    if (viewModeProp === undefined) setViewMode(mode)
    onViewModeChange?.(mode)
  }
  const [dpadVisible, setDpadVisible] = useState(false)
  const [satchelOpen, setSatchelOpen] = useState(false)
  const [cameraNorm, setCameraNorm] = useState(0)
  const [pointer, setPointer] = useState<NormPoint | null>(null)
  const bandRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const avatarRef = useRef<NormPoint>(spawn)
  const walkToken = useRef(0)
  const parallaxFrame = useRef(0)
  const pendingPointer = useRef<{ x: number; y: number } | null>(null)
  avatarRef.current = avatar
  const travelPending = useRef<{ door: string } | null>(null)
  const [clientTurn, setClientTurn] = useState(0)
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

  useEffect(() => () => {
    // A late server response belongs to the scene that initiated the walk.
    travelPending.current = null
    walkToken.current++
  }, [scene.locationId, sessionId])

  useEffect(() => () => {
    walkToken.current++
    if (parallaxFrame.current) window.cancelAnimationFrame(parallaxFrame.current)
  }, [])

  const paintAvatar = (point: NormPoint) => {
    const track = trackRef.current
    const band = bandRef.current
    if (!track || !band) return
    const width = band.clientWidth || 1
    const height = band.clientHeight || 1
    track.style.transform = `translate3d(${point.x * width}px, ${point.y * height}px, 0)`
    const avatarEl = track.querySelector<HTMLElement>('[data-testid="explore-avatar"]')
    if (avatarEl) {
      avatarEl.style.left = `${point.x * 100}%`
      avatarEl.style.top = `${point.y * 100}%`
    }
  }

  useEffect(() => {
    paintAvatar(avatarRef.current)
  }, [avatar.x, avatar.y, mobileLayout])

  const ctx = useMemo(() => defaultContext(timeOfDay, conditionContext), [timeOfDay, conditionContext])

  const economy = useExploreEconomyActions({
    scene,
    sessionId,
    condition: ctx,
    getAvatar: () => avatar,
    clientTurn,
    initialTakenLoot,
    initialShops,
    onClientTurnBump: () => setClientTurn((t) => t + 1),
    onActionResult,
  })
  const shownGold = playerGold ?? economy.inventory.goldGp

  const hotspots = useMemo(
    () =>
      filterHotspotsForView(scene, ctx).filter((h) => {
        if (h.once && economy.takenLoot.includes(h.id) && (h.type === "loot" || h.type === "container")) return false
        return isStandAtWalkable(scene, h)
      }),
    [scene, ctx, economy.takenLoot],
  )

  const actionBlocked = interactionDisabled || combat?.status === "active"
  const plateBlocked = actionBlocked || viewMode === "read"
  useEffect(() => {
    const trip = travelPending.current
    if (!trip) return
    const door = hotspots.find((h) => h.id === trip.door)
    if (plateBlocked || !door || (door.lockedWhen && evaluateCondition(door.lockedWhen, ctx))) {
      travelPending.current = null
    }
  }, [plateBlocked, ctx, hotspots])

  const visibleNpcSpawns = useMemo(() => {
    const visibleIds = new Set(hotspots.map((hotspot) => hotspot.id))
    return scene.npcSpawns.filter((spawn) => visibleIds.has(spawn.hotspotId))
  }, [scene.npcSpawns, hotspots])

  const walkTo = useCallback(
    (target: NormPoint, hotspotId?: string) => {
      const token = ++walkToken.current
      const goal = snapToNearestWalkable(scene.walkable, target.x, target.y)
      const from = avatarRef.current
      const path = findWalkPath(scene.walkable, from, goal)
      if (!path.length) return
      const fdx = goal.x - from.x
      const fdy = goal.y - from.y
      setFacing(Math.abs(fdy) > Math.abs(fdx) ? (fdy >= 0 ? "down" : "up") : fdx >= 0 ? "right" : "left")
      setWalking(true)

      const plateWidth = bandRef.current?.clientWidth ?? 390
      const totalNorm = pathLengthNorm([from, ...path])
      const durationMs = reducedMotion
        ? EXPLORE_REDUCED_MOTION_MS
        : Math.max(360, (totalNorm * plateWidth) / EXPLORE_WALK_SPEED_PX_PER_S * 1000)

      const steps = reducedMotion ? [path[path.length - 1]!] : path
      const stepMs = steps.length <= 1 ? durationMs : durationMs / steps.length
      bandRef.current?.style.setProperty("--explore-step-ms", `${Math.round(stepMs)}ms`)

      let idx = 0
      const advance = () => {
        if (walkToken.current !== token) return
        const next = steps[idx]
        if (!next) return
        avatarRef.current = next
        paintAvatar(next)
        if (mobileLayout) {
          setCameraNorm((prev) =>
            mobileCameraOffset(next, prev, { reducedMotion: reducedMotion }),
          )
        }
        idx += 1
        if (idx < steps.length) {
          window.setTimeout(advance, stepMs)
        } else {
          setAvatar(next)
          setWalking(false)
          if (hotspotId) {
            onArriveAtHotspot?.(hotspotId, next)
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
      setRadialHotspot(null)
      if (actionBlocked || travelPending.current) {
        setBanner({ text: "Wait for the current turn to finish.", tone: "refused" })
        return
      }
      if (verb === "inspect") {
        setBanner({
          text: hotspot.inspectText ?? `You take a closer look at ${hotspot.label}.`,
          tone: "hint",
        })
      }
      if (verb === "attack" && hotspot.type === "enemy" && onRequestCombat) {
        onRequestCombat(hotspot)
        return
      }
      if (onDmVerbSelect?.(verb, hotspot.id)) return
      const trip = verb === "go_through" ? { door: hotspot.id } : null
      if (trip) travelPending.current = trip
      try {
        const result = await economy.onRadialVerb(hotspot, verb, "radial")
        if (!result || (trip && travelPending.current !== trip)) return
        if (result.refused) {
          setBanner({ text: result.refused.reason, tone: "refused" })
        } else if (verb === "go_through") {
          const exit = scene.exits.find((e) => e.hotspotId === hotspot.id)
          const travel = result.applied.find((effect) => effect.type === "travel")
          if (!onTravel || !exit || travel?.locationId !== exit.to) {
            setBanner({ text: "That way is not open.", tone: "refused" })
            return
          }
          await onTravel(exit, result.actionId, avatar)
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
      } finally {
        if (trip === travelPending.current) travelPending.current = null
      }
      void source
    },
    [actionBlocked, avatar, economy, onDmVerbSelect, onRequestCombat, onTravel, scene.exits],
  )

  const engageHotspot = useCallback(
    (hotspot: ExploreHotspot) => {
      if (!isStandAtWalkable(scene, hotspot)) {
        setBanner({ text: "You cannot reach that from here.", tone: "refused" })
        return
      }
      const near =
        Math.abs(avatar.x - hotspot.standAt.x) < 0.02 && Math.abs(avatar.y - hotspot.standAt.y) < 0.02
      if (near && bandRef.current) {
        setBandSize({ width: bandRef.current.clientWidth, height: bandRef.current.clientHeight })
        setRadialHotspot(hotspot)
        return
      }
      setRadialHotspot(null)
      walkTo(hotspot.standAt, hotspot.id)
    },
    [avatar.x, avatar.y, scene, walkTo],
  )

  const resolvedPlace = resolveLocationId(scene.locationId)
  const placeTitle = resolvedPlace
    ? locationById(resolvedPlace).name
    : scene.locationId.replace(/^loc[-_]/, "").replace(/_/g, "-").replace(/-/g, " ")

  const handlePlateClick = (event: ReactPointerEvent<HTMLButtonElement>) => {
    if (viewMode === "read" || combat?.status === "active") return
    const rect = event.currentTarget.getBoundingClientRect()
    const x = (event.clientX - rect.left) / rect.width
    const y = (event.clientY - rect.top) / rect.height
    walkTo({ x, y })
  }

  const stepByCell = useCallback(
    (dx: number, dy: number) => {
      const cellX = 1 / 32
      const cellY = 1 / 18
      const current = avatarRef.current
      walkTo({
        x: current.x + dx * cellX,
        y: current.y + dy * cellY,
      })
    },
    [walkTo],
  )

  useEffect(() => {
    if (viewMode === "read") return
    const onKeyDown = (event: KeyboardEvent) => {
      if (composerFocused || movementKeysBlocked(event) || shouldIgnoreExploreWorldKeys(event)) return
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

  const clampedCameraNorm = Math.max(0, Math.min(1 - MOBILE_VISIBLE_PLATE_WIDTH, cameraNorm))
  const plateInnerStyle =
    mobileLayout && viewMode === "explore"
      ? {
          width: `${(1 / MOBILE_VISIBLE_PLATE_WIDTH) * 100}%`,
          transform: `translateX(${-clampedCameraNorm * 100}%)`,
        }
      : undefined

  return (
    <section
      className={cn(styles.exploreStage, className)}
      aria-labelledby={headingId}
      data-view-mode={viewMode}
    >
      <header className={styles.sceneHeader} hidden={hideSceneChrome}>
        <h2 id={headingId} style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)" }}>
          {placeTitle}
        </h2>
        <p className={styles.scenePlace}>
          {placeTitle}
        </p>
        <div className={styles.viewToggle} role="tablist" aria-label="Scene view">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "explore"}
            data-active={viewMode === "explore"}
            onClick={() => chooseViewMode("explore")}
          >
            Explore
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "read"}
            data-active={viewMode === "read"}
            onClick={() => chooseViewMode("read")}
          >
            Read
          </button>
        </div>
      </header>
      <p className={styles.viewStatus} role="status">
        {viewMode === "read" ? `Reading ${placeTitle}` : `Exploring ${placeTitle}`}
      </p>

      {banner ? <ExploreActionBanner message={banner.text} tone={banner.tone} /> : null}
      {hideSceneChrome ? null : <ExploreInventoryBar open={satchelOpen} onToggle={() => setSatchelOpen((v) => !v)} goldGp={shownGold} stacks={economy.inventory.stacks} />}

      <div
        ref={bandRef}
        className={styles.sceneBand}
        data-read={viewMode === "read"}
        onPointerMove={(e) => {
          if (e.pointerType === "touch") return
          pendingPointer.current = { x: e.clientX, y: e.clientY }
          if (parallaxFrame.current) return
          parallaxFrame.current = window.requestAnimationFrame(() => {
            parallaxFrame.current = 0
            const pending = pendingPointer.current
            const band = bandRef.current
            if (!pending || !band) return
            const rect = band.getBoundingClientRect()
            setPointer({
              x: (pending.x - rect.left) / rect.width,
              y: (pending.y - rect.top) / rect.height,
            })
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
        <div
          className={styles.plateViewport}
          data-mobile={mobileLayout}
          hidden={viewMode === "read"}
          aria-hidden={viewMode === "read"}
        >
          <div className={styles.plateInner} style={plateInnerStyle}>
            <ExplorePlate scene={scene} timeOfDay={ctx.time} parallax={parallax} />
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
            <div
              ref={trackRef}
              data-explore-track=""
              style={{
                position: "absolute",
                inset: 0,
                transform: "translate3d(0px, 0px, 0)",
                pointerEvents: "none",
              }}
            >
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
            goldGp={shownGold}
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
            rollResult={
              combatRollResult
                ? {
                    d20: combatRollResult.d20,
                    modifier: combatRollResult.total - combatRollResult.d20,
                    total: combatRollResult.total,
                    success: combatRollResult.success,
                    label: combatRollResult.label ?? "",
                  }
                : undefined
            }
            walkable={scene.walkable}
            disabled={Boolean(economy.busy)}
            sessionId={sessionId ?? "explore-session"}
            onPlayerAction={onCombatPlayerAction}
          />
        ) : null}

        <div
          className={styles.dpad}
          data-visible={viewMode === "explore" && dpadVisible && combat?.status !== "active" ? "true" : "false"}
          aria-label="Movement pad"
          hidden={viewMode === "read"}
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
        {viewMode === "read" ? (
          <div className={styles.readPanel} role="list" aria-label={`Actions in ${placeTitle}`}>
            <p className={styles.readHeading}>Places and people in {placeTitle}</p>
            {hotspots.map((hotspot) => {
              const verbs = radialActionsForHotspot(hotspot.actions as RadialActionVerb[])
              const verb = verbs[0]
              if (!verb) return null
              return (
                <button
                  key={hotspot.id}
                  type="button"
                  role="listitem"
                  disabled={actionBlocked}
                  onClick={() => void runHotspotAction(hotspot, verb, "tap")}
                >
                  <span>{hotspot.label}</span>
                  <span className="whitespace-nowrap">{radialActionLabel(verb)}</span>
                </button>
              )
            })}
            {hotspots.length === 0 ? <p>Nothing here to read yet.</p> : null}
          </div>
        ) : null}
      </div>
    </section>
  )
}
