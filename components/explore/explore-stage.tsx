"use client"

import {
  useImperativeHandle,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type Ref,
} from "react"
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
import { isStandAtWalkable, markerPositions } from "@/lib/game/explore/hotspot-target"
import {
  matchHotspotCommand,
  radialActionLabel,
  type RadialActionVerb,
} from "@/lib/game/explore/radial-actions"
import type { ExploreHotspot } from "@/lib/game/explore/schema"
import {
  evaluateCondition,
  filterHotspotsForView,
  type ConditionContext,
} from "@/lib/game/explore/conditions"
import { commandText, type CommandHandler, type CommandResult } from "@/lib/game/action-commands"
import { CommandForm, navigateButtons } from "@/components/game/command-form"
import { EXPLORE_WALK_COLS, EXPLORE_WALK_ROWS, normToWalkCell } from "@/lib/game/explore/schema"
import {
  cellCenterNorm,
  EXPLORE_WALK_SPEED_PX_PER_S,
  findWalkPath,
  pathLengthNorm,
  snapToNearestWalkable,
  type NormPoint,
} from "@/lib/game/explore/path"
import type { ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import { encounterHotspots } from "@/lib/game/explore/combat-triggers"
import { ExploreCombatOverlay } from "@/components/explore/combat/explore-combat-overlay"
import type { ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import { cn } from "@/lib/utils"

const directions: Record<string, [number, number]> = {
  up: [0, -1],
  left: [-1, 0],
  down: [0, 1],
  right: [1, 0],
}
const movementKeys: Record<string, string> = { w: "up", a: "left", s: "down", d: "right" }
const arrows: Record<string, string> = { up: "↑", left: "←", down: "↓", right: "→" }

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
  commandRef?: Ref<CommandHandler>
  onArriveAtHotspot?: (hotspotId: string, point: NormPoint) => void
  onActionResult?: (result: ActionResult) => void
  onDmVerbSelect?: (
    verb: RadialActionVerb,
    hotspotId: string,
    source: "typed" | "radial",
  ) => boolean
  interactionDisabled?: boolean
  hasDraft?: boolean
  initialTakenLoot?: string[]
  initialShops?: Record<string, unknown>
  combat?: ExploreCombatPhase | null
  combatBanner?: string
  combatHitChanceLine?: string
  combatRollResult?: { d20: number; total: number; success: boolean; label?: string }
  onCombatPlayerAction?: (action: PlayerAction) => void
  onRequestCombat?: (hotspot: ExploreHotspot, avatar: NormPoint) => void
}

function defaultContext(partial?: Partial<ConditionContext>): ConditionContext {
  return {
    time: "afternoon",
    allowMature: false,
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
  commandRef,
  composerFocused = false,
  conditionContext,
  className,
  sessionId = "explore-dev-preview",
  onArriveAtHotspot,
  onActionResult,
  onDmVerbSelect,
  interactionDisabled = false,
  hasDraft = false,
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
  const [satchel, setSatchel] = useState(false)
  const [pointer, setPointer] = useState<NormPoint | null>(null)
  const stage = useRef<HTMLElement>(null)
  const viewport = useRef<HTMLDivElement>(null)
  const plate = useRef<HTMLDivElement>(null)
  const [size, setSize] = useState({ width: 544, height: 304 })
  const opener = useRef<HTMLElement | null>(null)
  const combatReturn = useRef<{ marker: string; trigger: HTMLElement | null } | null>(null)
  const combatCommands = useRef<CommandHandler>(null)
  const timer = useRef<number | undefined>(undefined)
  const [stepMs, setStepMs] = useState(0)
  const [clientTurn, setClientTurn] = useState(0)
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [banner, setBanner] = useState<{ text: string; tone: "refused" | "hint" } | null>(null)
  const headingId = useId()
  const menuId = useId()
  const helpId = useId()

  const ctx = useMemo(
    () => defaultContext({ time: timeOfDay as ConditionContext["time"], ...conditionContext }),
    [conditionContext, timeOfDay],
  )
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
      [
        ...filterHotspotsForView(scene, ctx),
        ...(onRequestCombat && (scene.rating !== "mature" || ctx.allowMature)
          ? encounterHotspots(scene)
          : []),
      ].filter((h) => {
        if (
          h.once &&
          economy.takenLoot.includes(h.id) &&
          (h.type === "loot" || h.type === "container")
        )
          return false
        return isStandAtWalkable(scene, h)
      }),
    [scene, ctx, economy.takenLoot, onRequestCombat],
  )

  const fighting = combat?.status === "active"
  const blocked = interactionDisabled || economy.busy
  const positions = useMemo(
    () => markerPositions(hotspots, size.width, size.height),
    [hotspots, size],
  )
  useEffect(() => {
    if (!plate.current || typeof ResizeObserver === "undefined") return
    const observer = new ResizeObserver(([entry]) => {
      const rect = entry?.contentRect
      if (rect?.width && rect.height) setSize({ width: rect.width, height: rect.height })
    })
    observer.observe(plate.current)
    return () => observer.disconnect()
  }, [viewMode, fighting])
  const selected =
    !blocked && !fighting && !hasDraft ? hotspots.find((h) => h.id === selectedId) : null

  useEffect(() => {
    if (blocked || fighting || hasDraft) setSelectedId(null)
  }, [blocked, fighting, hasDraft])

  useEffect(() => {
    if (fighting || !combatReturn.current) return
    const { marker, trigger } = combatReturn.current
    combatReturn.current = null
    if (document.activeElement !== document.body) return
    // The fight replaces the marker list. A typed command may have come from
    // the board composer, which stays mounted across the entire encounter.
    const buttons = stage.current?.querySelectorAll<HTMLButtonElement>("[data-hotspot]")
    const restored = Array.from(buttons ?? []).find((button) => button.dataset.hotspot === marker)
    const target = trigger?.isConnected && trigger !== document.body ? trigger : restored
    if (target && !target.matches(":disabled")) target.focus()
    else stage.current?.focus()
  }, [fighting])

  useEffect(() => () => window.clearTimeout(timer.current), [])

  // Native scrolling also keeps keyboard-focused targets in view on narrow screens.
  useEffect(() => {
    const el = viewport.current
    if (!el || viewMode === "read" || (el.contains(document.activeElement) && !walking)) return
    el.scrollLeft = avatar.x * el.scrollWidth - el.clientWidth / 2
  }, [avatar.x, viewMode, walking])

  function closeMenu(restoreFocus: boolean) {
    setSelectedId(null)
    if (restoreFocus) opener.current?.focus()
  }

  function walkTo(target: NormPoint, hotspotId?: string) {
    if (blocked || fighting || economy.shopUi) return
    const goal = snapToNearestWalkable(scene.walkable, target.x, target.y)
    const path = findWalkPath(scene.walkable, avatar, goal)
    if (!path.length) return
    window.clearTimeout(timer.current)
    setFacing(goal.x >= avatar.x ? "right" : "left")
    const width = viewport.current?.scrollWidth || 390
    const duration =
      ((pathLengthNorm([avatar, ...path]) * width) / EXPLORE_WALK_SPEED_PX_PER_S) * 1000
    const ms = reducedMotion ? 0 : duration / path.length
    setStepMs(ms)
    let i = reducedMotion ? path.length - 1 : 0
    const advance = () => {
      const next = path[i++]!
      setAvatar(next)
      setWalking(i < path.length)
      if (i < path.length) timer.current = window.setTimeout(advance, ms)
      else if (hotspotId) onArriveAtHotspot?.(hotspotId, next)
    }
    advance()
  }

  async function runHotspotAction(
    hotspot: ExploreHotspot,
    verb: RadialActionVerb,
    source: "typed" | "radial",
  ) {
    if (blocked || fighting || !hotspot.actions.includes(verb)) return
    if (selected) closeMenu(source === "radial")
    if (hotspot.lockedWhen && evaluateCondition(hotspot.lockedWhen, ctx)) {
      setBanner({ text: hotspot.lockedWhen.reason, tone: "refused" })
      return
    }
    setBanner(null)
    if (verb === "attack" && hotspot.type === "enemy" && onRequestCombat) {
      combatReturn.current = {
        marker: hotspot.id,
        trigger:
          source === "radial" ? opener.current : (document.activeElement as HTMLElement | null),
      }
      onRequestCombat(hotspot, avatar)
      return
    }
    if (onDmVerbSelect?.(verb, hotspot.id, source)) return
    try {
      const result = await economy.onRadialVerb(hotspot, verb, source)
      if (!result) return
      if (result.refused) {
        setBanner({ text: result.refused.reason, tone: "refused" })
      } else {
        setBanner({ text: result.narrationHint, tone: "hint" })
        for (const effect of result.applied) {
          if (effect.type === "move_avatar") setAvatar({ x: effect.x, y: effect.y })
        }
      }
    } catch {
      setBanner({ text: "Something interrupted that action. Try again.", tone: "refused" })
    }
  }

  function engage(hotspot: ExploreHotspot, trigger: HTMLElement | null, verb?: RadialActionVerb) {
    if (blocked || fighting) return
    if (hotspot.type !== "enemy") walkTo(hotspot.standAt, hotspot.id)
    if (verb) {
      void runHotspotAction(hotspot, verb, "typed")
    } else {
      opener.current = trigger
      setSelectedId(hotspot.id)
    }
  }

  function step(direction: string, distance = 1) {
    const [dx, dy] = directions[direction]!
    walkTo({
      x: avatar.x + (dx * distance) / EXPLORE_WALK_COLS,
      y: avatar.y + (dy * distance) / EXPLORE_WALK_ROWS,
    })
  }

  function moveKey(event: KeyboardEvent<HTMLButtonElement>) {
    if (
      composerFocused ||
      selected ||
      event.altKey ||
      event.metaKey ||
      event.ctrlKey ||
      event.nativeEvent.isComposing
    )
      return
    const key = event.key.toLowerCase().replace(/^arrow/, "")
    const direction = movementKeys[key] ?? key
    if (!Object.hasOwn(directions, direction)) return
    event.preventDefault()
    event.stopPropagation()
    step(direction, event.shiftKey ? 2 : 1)
  }

  function run(text: string): CommandResult {
    const command = commandText(text)
    if (command === "satchel" || command === "close satchel" || command === "open satchel") {
      setSatchel(command === "satchel" ? !satchel : command === "open satchel")
      return true
    }
    if (fighting) return combatCommands.current?.run(text) ?? false
    if (["close", "close action menu"].includes(command) && selected) {
      closeMenu(true)
      return true
    }
    if (command === "read" || command === "explore") {
      setViewMode(command)
      return true
    }
    const direction = /^(?:walk|move) (up|down|left|right)$/.exec(command)
    const cell = /^(?:walk|move)(?: to)? (\d+)[, ]+(\d+)$/.exec(command)
    const match = matchHotspotCommand(text, hotspots, selected || null)
    const pad = ["move", "movement pad", "move with direction buttons", "walk in scene"].includes(
      command,
    )
    if (!direction && !match && !cell && !pad) return false
    if (blocked || economy.shopUi) return "Wait until scene actions are available."
    if (direction) step(direction[1]!)
    else if (cell) {
      const row = Number(cell[1]),
        col = Number(cell[2])
      if (!row || !col || row > EXPLORE_WALK_ROWS || col > EXPLORE_WALK_COLS) {
        return "Choose a row from 1 to 18 and a column from 1 to 32."
      }
      walkTo(cellCenterNorm(row - 1, col - 1))
    } else if (match) {
      if ("error" in match) return match.error
      engage(match.hotspot, document.activeElement as HTMLElement, match.verb)
    } else {
      setViewMode("explore")
      setDpadVisible(!dpadVisible)
    }
    return true
  }

  useImperativeHandle(commandRef, () => ({ run }))

  function marker(hotspot: ExploreHotspot, index: number) {
    const expanded = selected && selected.id === hotspot.id
    const center = positions[index]!
    const read = viewMode === "read"
    const actions = hotspot.actions.map(radialActionLabel).join(", ")
    return (
      <button
        key={hotspot.id}
        type="button"
        data-hotspot={hotspot.id}
        className={read ? styles.actionRow : styles.hotspotButton}
        style={
          read
            ? undefined
            : {
                left: `${(center.x * 100) / size.width}%`,
                top: `${(center.y * 100) / size.height}%`,
              }
        }
        aria-label={
          read ? undefined : `${index + 1}. ${hotspot.label}, ${hotspot.type}. ${actions}`
        }
        aria-haspopup="menu"
        aria-expanded={!!expanded}
        aria-controls={expanded ? menuId : undefined}
        disabled={blocked || hasDraft}
        title={hotspot.label + " · " + actions}
        onClick={(event) => engage(hotspot, event.currentTarget)}
        onContextMenu={(event) => {
          event.preventDefault()
          engage(hotspot, event.currentTarget)
        }}
      >
        <span>{index + 1}</span>
        {read && (
          <span>
            {hotspot.label}
            <small>{actions}</small>
          </span>
        )}
      </button>
    )
  }

  const cell = normToWalkCell(avatar.x, avatar.y)
  const parallax =
    pointer && !reducedMotion ? { x: (pointer.x - 0.5) * 12, y: (pointer.y - 0.5) * 8 } : undefined
  const help =
    "Choose a marker or type an action and name, like “inspect #1”. Use arrows or WASD on the scene to walk."
  return (
    <section
      ref={stage}
      tabIndex={-1}
      className={cn(styles.exploreStage, className)}
      aria-labelledby={headingId}
      data-view-mode={viewMode}
    >
      <header className={styles.sceneHeader}>
        <h2 id={headingId} className="sr-only">
          {scene.locationId.replace(/^loc-/, "").replace(/-/g, " ")}
        </h2>
        {!fighting && (
          <div
            className={styles.viewToggle}
            role="group"
            aria-label="Scene view"
            onKeyDown={(event) => navigateButtons(event)}
          >
            <button
              type="button"
              aria-pressed={viewMode === "explore"}
              onClick={() => setViewMode("explore")}
            >
              Explore
            </button>
            <button
              type="button"
              aria-pressed={viewMode === "read"}
              onClick={() => setViewMode("read")}
            >
              Read
            </button>
            {viewMode === "explore" && (
              <button
                type="button"
                aria-expanded={dpadVisible}
                disabled={blocked}
                aria-label="Move with direction buttons"
                onClick={() => setDpadVisible(!dpadVisible)}
              >
                Move
              </button>
            )}
          </div>
        )}
        <ExploreInventoryBar
          goldGp={economy.inventory.goldGp}
          stacks={economy.inventory.stacks}
          open={satchel}
          onToggle={() => setSatchel(!satchel)}
        />
      </header>

      {!fighting && banner && <ExploreActionBanner message={banner.text} tone={banner.tone} />}
      {!fighting && combatBanner && <ExploreActionBanner message={combatBanner} tone="hint" />}

      <div className={styles.sceneBand} data-read={viewMode === "read" && !fighting}>
        {!fighting &&
          (viewMode === "read" ? (
            <div
              className={styles.readPanel}
              role="group"
              aria-label="Scene actions"
              onKeyDown={(event) => navigateButtons(event)}
            >
              <p>{help}</p>
              {hotspots.map(marker)}
            </div>
          ) : (
            <div ref={viewport} className={styles.plateViewport}>
              <div
                ref={plate}
                className={styles.plateInner}
                style={{ "--explore-step-ms": `${Math.round(stepMs)}ms` } as CSSProperties}
                onPointerMove={(event) => {
                  if (reducedMotion || event.pointerType !== "mouse") return
                  const rect = event.currentTarget.getBoundingClientRect()
                  setPointer({
                    x: (event.clientX - rect.left) / rect.width,
                    y: (event.clientY - rect.top) / rect.height,
                  })
                }}
              >
                <ExplorePlate scene={scene} timeOfDay={timeOfDay} parallax={parallax} />
                <button
                  type="button"
                  className={styles.walkPlane}
                  aria-label="Walk in scene"
                  aria-describedby={helpId}
                  aria-expanded={dpadVisible}
                  onKeyDown={moveKey}
                  disabled={blocked}
                  onClick={(event) => {
                    if (!event.detail) {
                      setDpadVisible(!dpadVisible)
                      return
                    }
                    const rect = event.currentTarget.getBoundingClientRect()
                    walkTo({
                      x: (event.clientX - rect.left) / rect.width,
                      y: (event.clientY - rect.top) / rect.height,
                    })
                  }}
                />
                {scene.npcSpawns.map((spawn) => {
                  const pos = spawn.schedule ? spawn.schedule[ctx.time] : spawn.at
                  if (
                    !pos ||
                    !evaluateCondition(spawn.visibleWhen, ctx) ||
                    !hotspots.some((h) => h.id === spawn.hotspotId)
                  )
                    return null
                  return (
                    <ExploreNpcActor
                      key={spawn.npcId}
                      npcId={spawn.npcId}
                      x={pos.x}
                      y={pos.y}
                      facing={spawn.facing}
                    />
                  )
                })}
                <div
                  role="group"
                  aria-label="Scene markers"
                  onKeyDown={(event) => navigateButtons(event)}
                >
                  {hotspots.map(marker)}
                </div>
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
          ))}

        {selected && (
          <ExploreRadialMenu
            key={selected.id}
            id={menuId}
            hotspot={selected}
            onSelect={(verb) => void runHotspotAction(selected, verb, "radial")}
            onClose={closeMenu}
          />
        )}

        {economy.shopUi ? (
          <ExploreShopSheet
            shopId={economy.shopUi.shopId}
            shopStateRaw={economy.shopStates[economy.shopUi.shopId]}
            goldGp={economy.inventory.goldGp}
            stacks={economy.inventory.stacks}
            mode={economy.shopUi.mode}
            notice={economy.shopUi.notice}
            busy={blocked}
            onBuy={economy.onShopBuy}
            onSell={economy.onShopSell}
            onClose={() => economy.setShopUi(null)}
          />
        ) : null}

        {economy.lootToast ? <ExploreLootToast message={economy.lootToast} /> : null}

        {combat && combat.status === "active" && onCombatPlayerAction ? (
          <ExploreCombatOverlay
            combat={combat}
            walkable={scene.walkable}
            disabled={blocked}
            commandRef={combatCommands}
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

        {dpadVisible && viewMode === "explore" && !fighting && (
          <div
            className={styles.dpad}
            role="group"
            aria-label="Movement pad"
            onKeyDown={(event) => navigateButtons(event)}
          >
            {Object.keys(directions).map((dir) => (
              <button
                key={dir}
                type="button"
                className={styles.dpadButton}
                disabled={blocked}
                aria-label={"Walk " + dir}
                onClick={() => step(dir)}
              >
                {arrows[dir]}
              </button>
            ))}
          </div>
        )}
      </div>
      {!fighting && (
        <div id={helpId} className={styles.help}>
          <span role="status">{!walking && `Row ${cell.row + 1}, column ${cell.col + 1}.`}</span>{" "}
          {viewMode === "explore" &&
            "Read lists all markers. Focus the scene to walk with arrows or WASD."}
        </div>
      )}
      {!commandRef && (
        <CommandForm
          label={fighting ? "Combat command" : "Scene command"}
          hint={fighting ? "Type an action, such as Attack or End turn." : help}
          disabled={blocked}
          run={run}
        />
      )}
    </section>
  )
}
