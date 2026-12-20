"use client"

import { useCallback, useEffect, useMemo, useRef, useState, type Ref } from "react"
import { ExploreStage } from "@/components/explore/explore-stage"
import { patchExploreCombat, patchExploreState } from "@/app/actions/explore-state-actions"
import type { ActionResult } from "@/lib/game/explore/action-types"
import { makeHotspotPlayerAction } from "@/lib/game/explore/action-client"
import { readCombatFromMemory } from "@/lib/game/explore/combat-memory"
import {
  resolveExploreCombatAction,
  resolveExploreCombatEnemyTurn,
} from "@/lib/game/explore/combat-resolve"
import { combatStartFromHotspot } from "@/lib/game/explore/combat-triggers"
import { startExploreCombat } from "@/lib/game/explore/combat-start"
import type { CombatActionResult, ExploreCombatPhase } from "@/lib/game/explore/combat-types"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { ExploreHotspot, ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import { normToWalkCell } from "@/lib/game/explore/schema"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import { sceneConditions } from "@/lib/game/explore/conditions"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import type { CommandHandler } from "@/lib/game/action-commands"
import type { NormPoint } from "@/lib/game/explore/path"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
const LOCAL_VERBS = new Set<RadialActionVerb>(["open", "pick_up", "buy"])

export type ExploreBoardMountProps = {
  sessionId: string
  scene: ExploreScene
  storyMemory: Record<string, unknown> | null | undefined
  harborLook?: string
  ancestry?: string
  allowMature: boolean
  disabled?: boolean
  hasDraft?: boolean
  commandRef?: Ref<CommandHandler>
  onCombatChange?: (active: boolean) => void
  persist?: boolean
  className?: string
  onSubmitExploreTurn: (payload: ExploreActionRequest, hint: string) => Promise<void>
}

export function ExploreBoardMount({
  sessionId,
  scene,
  storyMemory,
  harborLook,
  ancestry,
  allowMature,
  disabled = false,
  hasDraft,
  commandRef,
  onCombatChange,
  persist = true,
  className,
  onSubmitExploreTurn,
}: ExploreBoardMountProps) {
  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const pos = exploreState.pos[scene.locationId] ?? scene.spawns.default
  const [clientTurn, setClientTurn] = useState(0)
  const [combat, setCombat] = useState<ExploreCombatPhase | null>(() => {
    const saved = readCombatFromMemory(storyMemory)
    return saved?.status === "active" && saved.locationId === scene.locationId ? saved : null
  })
  const fighting = !!combat
  useEffect(() => {
    onCombatChange?.(fighting)
    return () => { if (fighting) onCombatChange?.(false) }
  }, [fighting, onCombatChange])
  const [combatUi, setCombatUi] = useState<{
    banner?: string
    hitChanceLine?: string
    rollResult?: CombatActionResult["roll"]
  }>({})
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const combatTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const conditionContext = useMemo(() => sceneConditions(storyMemory, allowMature), [storyMemory, allowMature])
  const pending = useRef<Partial<ExplorePersistedState>>({})
  const schedulePersist = useCallback(
    (patch: Partial<ExplorePersistedState>) => {
      if (!persist) return
      pending.current = { ...pending.current, ...patch }
      if (persistTimer.current) clearTimeout(persistTimer.current)
      persistTimer.current = setTimeout(() => {
        const changes = pending.current
        pending.current = {}
        void patchExploreState(sessionId, changes).catch(() => undefined)
      }, 400)
    },
    [sessionId, persist],
  )

  const persistCombat = useCallback(
    (next: ExploreCombatPhase | null) => {
      if (!persist) return
      if (combatTimer.current) clearTimeout(combatTimer.current)
      combatTimer.current = setTimeout(() => {
        void patchExploreCombat(sessionId, next).catch(() => undefined)
      }, 200)
    },
    [sessionId, persist],
  )

  const buildRequest = useCallback(
    (verb: RadialActionVerb, hotspotId: string, source: "radial" | "typed"): ExploreActionRequest => {
      const hotspot = scene.hotspots.find((h) => h.id === hotspotId)
      const action = makeHotspotPlayerAction({
        sessionId,
        source,
        verb,
        hotspotId,
        kind: hotspot ? hotspotTargetKind(hotspot) : "object",
        clientTurn,
      })
      return {
        action,
        locationId: scene.locationId,
        exploreState: {
          takenLoot: exploreState.takenLoot,
          pos: { ...exploreState.pos, ...pending.current.pos },
          shops: exploreState.shops,
        },
        conditionContext: {
          time: conditionContext.time,
          allowMature: conditionContext.allowMature,
          questFlags: conditionContext.questFlags,
        },
      }
    },
    [clientTurn, conditionContext, exploreState, scene, sessionId],
  )

  const onActionResult = useCallback(
    (result: ActionResult) => {
      if (result.exploreEconomyState) {
        schedulePersist({
          takenLoot: result.exploreEconomyState.takenLoot,
          shops: result.exploreEconomyState.shops,
        })
      }
    },
    [schedulePersist],
  )

  const onArriveAtHotspot = useCallback(
    (_id: string, avatar: NormPoint) => {
      schedulePersist({ pos: { [scene.locationId]: avatar } })
    },
    [scene.locationId, schedulePersist],
  )

  function runRadialToDm(verb: RadialActionVerb, hotspotId: string, source: "radial" | "typed") {
    if (disabled || combat || (hasDraft && source === "radial")) return
    const req = buildRequest(verb, hotspotId, source)
    void onSubmitExploreTurn(req, buildExploreCanonicalSentence(scene, req.action))
    setClientTurn(t => t + 1)
  }

  const applyCombat = useCallback((result: CombatActionResult) => {
    setCombatUi({ banner: result.refused?.reason ?? result.ui?.banner ?? result.narrationHint,
      hitChanceLine: result.roll?.label, rollResult: result.roll })
    if (!result.combat || result.refused) return
    const active = result.combat.status === "active" ? result.combat : null
    setCombat(active)
    persistCombat(active)
  }, [persistCombat])

  // This also resumes an enemy turn after a reload. Leave no scheduled moves behind on scene changes.
  useEffect(() => {
    if (!combat || disabled) return
    const actor = combat.fighters.find(f => f.id === combat.order[combat.turnIndex])
    if (actor?.team !== "enemy") return
    const timer = window.setTimeout(() => {
      applyCombat(resolveExploreCombatEnemyTurn(combat, scene.walkable))
    }, 400)
    return () => window.clearTimeout(timer)
  }, [applyCombat, combat, disabled, scene.walkable])

  const onCombatPlayerAction = useCallback(
    (action: PlayerAction) => {
      if (disabled || !combat) return
      const contentMode = allowMature ? "mature" : "standard"
      applyCombat(resolveExploreCombatAction({ action, combat, contentMode }, scene.walkable))
    },
    [allowMature, applyCombat, combat, disabled, scene.walkable],
  )

  const onRequestCombat = useCallback(
    (hotspot: ExploreHotspot, avatar: NormPoint) => {
      if (disabled || combat) return
      const cell = normToWalkCell(avatar.x, avatar.y)
      const input = combatStartFromHotspot({
        sessionId,
        scene,
        hotspot,
        clientTurn,
        seed: `${sessionId}-${clientTurn}-${hotspot.id}`,
        playerCell: cell,
      })
      if (!input) return
      const { combat: started, result } = startExploreCombat(input, scene)
      if (!started.fighters.some(f => f.team === "enemy")) {
        setCombatUi({ banner: "That encounter is not available." })
        return
      }
      applyCombat(result)
      setClientTurn(t => t + 1)
    },
    [applyCombat, clientTurn, combat, disabled, scene, sessionId],
  )

  return (
    <ExploreStage
      className={className}
      scene={scene}
      sessionId={sessionId}
      timeOfDay={conditionContext.time}
      initialPosition={pos}
      harborLook={harborLook}
      ancestry={ancestry}
      conditionContext={conditionContext}
      initialTakenLoot={exploreState.takenLoot}
      initialShops={exploreState.shops}
      commandRef={commandRef}
      hasDraft={hasDraft}
      onArriveAtHotspot={onArriveAtHotspot}
      onActionResult={onActionResult}
      combat={combat}
      combatBanner={combatUi.banner}
      combatHitChanceLine={combatUi.hitChanceLine}
      combatRollResult={combatUi.rollResult}
      onCombatPlayerAction={onCombatPlayerAction}
      onRequestCombat={onRequestCombat}
      onDmVerbSelect={(verb, hotspotId, source) => {
        if (LOCAL_VERBS.has(verb)) return false
        runRadialToDm(verb, hotspotId, source)
        return true
      }}
      interactionDisabled={disabled}
    />
  )
}