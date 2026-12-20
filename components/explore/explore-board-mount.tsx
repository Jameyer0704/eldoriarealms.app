"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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
import type { NormPoint } from "@/lib/game/explore/path"
import type { ExploreHotspot, ExploreScene, PlayerAction } from "@/lib/game/explore/schema"
import { normToWalkCell } from "@/lib/game/explore/schema"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import { buildExploreCanonicalSentence } from "@/lib/game/explore/dm-sentence"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import { conditionsForLocation } from "@/lib/game/explore/conditions"

const DM_VERBS = new Set<RadialActionVerb>(["inspect", "talk", "flirt", "cast"])

export type ExploreBoardMountProps = {
  sessionId: string
  scene: ExploreScene
  storyMemory: Record<string, unknown> | null | undefined
  harborLook?: string
  ancestry?: string
  allowMature: boolean
  disabled?: boolean
  persistProgress?: boolean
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
  persistProgress = true,
  className,
  onSubmitExploreTurn,
}: ExploreBoardMountProps) {
  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const pos = exploreState.pos[scene.locationId] ?? scene.spawns.default
  const [clientTurn, setClientTurn] = useState(0)
  const [combat, setCombat] = useState<ExploreCombatPhase | null>(() =>
    readCombatFromMemory(storyMemory ?? {}),
  )
  const [combatUi, setCombatUi] = useState<{
    banner?: string
    hitChanceLine?: string
    rollResult?: CombatActionResult["roll"]
  }>({})
  const pending = useRef<Partial<ExplorePersistedState>>({})
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const combatTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => {
    setCombat(readCombatFromMemory(storyMemory ?? {}))
  }, [storyMemory])

  const conditionContext = useMemo(
    () => conditionsForLocation(scene, storyMemory, allowMature),
    [allowMature, scene, storyMemory],
  )

  const schedulePersist = useCallback(
    (patch: Partial<ExplorePersistedState>) => {
      if (!persistProgress) return
      if (persistTimer.current) clearTimeout(persistTimer.current)
      pending.current = { ...pending.current, ...patch }
      persistTimer.current = setTimeout(() => {
        const next = pending.current
        pending.current = {}
        persistTimer.current = null
        void patchExploreState(sessionId, next).catch(() => undefined)
      }, 400)
    },
    [persistProgress, sessionId],
  )

  const persistCombat = useCallback(
    (next: ExploreCombatPhase | null) => {
      if (!persistProgress) return
      if (combatTimer.current) clearTimeout(combatTimer.current)
      combatTimer.current = setTimeout(() => {
        void patchExploreCombat(sessionId, next).catch(() => undefined)
      }, 200)
    },
    [persistProgress, sessionId],
  )

  const buildRequest = useCallback(
    (verb: RadialActionVerb | "travel", hotspotId: string, actionId?: string): ExploreActionRequest => {
      const hotspot = scene.hotspots.find((h) => h.id === hotspotId)
      const action = makeHotspotPlayerAction({
        actionId,
        sessionId,
        source: "radial",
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
          pos: exploreState.pos,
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
    (_hotspotId: string, position: NormPoint) => {
      schedulePersist({
        pos: { ...exploreState.pos, [scene.locationId]: position },
      })
    },
    [exploreState.pos, scene.locationId, schedulePersist],
  )

  const runRadialToDm = useCallback(
    async (verb: RadialActionVerb, hotspotId: string) => {
      if (disabled) return
      const req = buildRequest(verb, hotspotId)
      await onSubmitExploreTurn(req, `Explore ${verb}`)
      setClientTurn((t) => t + 1)
    },
    [buildRequest, disabled, onSubmitExploreTurn],
  )

  const runEnemyTurns = useCallback(
    (phase: ExploreCombatPhase) => {
      const actor = phase.fighters.find((f) => f.id === phase.order[phase.turnIndex])
      if (!actor || actor.team !== "enemy" || phase.status !== "active") return
      const er = resolveExploreCombatEnemyTurn(phase, scene.walkable)
      const next = er.combat ?? phase
      setCombat(next.status === "active" ? next : null)
      setCombatUi({ banner: er.ui?.banner ?? er.narrationHint, hitChanceLine: er.roll?.label, rollResult: er.roll })
      persistCombat(next.status === "active" ? next : null)
      if (next.status === "active") {
        window.setTimeout(() => runEnemyTurns(next), 400)
      }
    },
    [persistCombat, scene.walkable],
  )

  const onCombatPlayerAction = useCallback(
    (action: PlayerAction) => {
      if (!combat) return
      const contentMode = allowMature ? "mature" : "standard"
      const res = resolveExploreCombatAction({ action, combat, contentMode }, scene.walkable)
      const next = res.combat ?? combat
      const active = next.status === "active" ? next : null
      setCombat(active)
      setCombatUi({
        banner: res.ui?.banner ?? res.narrationHint,
        hitChanceLine: res.roll?.label,
        rollResult: res.roll,
      })
      persistCombat(active)
      if (active) {
        window.setTimeout(() => runEnemyTurns(active), 300)
      }
    },
    [allowMature, combat, persistCombat, runEnemyTurns, scene.walkable],
  )

  const onRequestCombat = useCallback(
    (hotspot: ExploreHotspot) => {
      if (disabled || combat) return
      const cell = normToWalkCell(pos.x, pos.y)
      const input = combatStartFromHotspot({
        sessionId,
        scene,
        hotspot,
        clientTurn,
        seed: `${sessionId}-${clientTurn}-${hotspot.id}`,
        playerCell: cell,
      })
      if (!input) return
      const { combat: started } = startExploreCombat(input, scene)
      setCombat(started)
      setCombatUi({ banner: started.status === "active" ? undefined : undefined })
      persistCombat(started)
      setClientTurn((t) => t + 1)
      window.setTimeout(() => runEnemyTurns(started), 300)
    },
    [clientTurn, combat, disabled, persistCombat, pos.x, pos.y, runEnemyTurns, scene, sessionId],
  )

  return (
    <ExploreStage
      key={scene.locationId}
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
      composerFocused={false}
      onArriveAtHotspot={onArriveAtHotspot}
      onActionResult={onActionResult}
      onTravel={async (exit, actionId, departure) => {
        if (disabled || combat?.status === "active") return
        const req = buildRequest("travel", exit.hotspotId, actionId)
        // The travel turn carries the last approach. Don't replay a stale patch after arrival.
        if (persistTimer.current) clearTimeout(persistTimer.current)
        persistTimer.current = null
        req.exploreState = { ...pending.current, pos: { [scene.locationId]: departure } }
        pending.current = {}
        const hint = buildExploreCanonicalSentence(scene, req.action)
        await onSubmitExploreTurn(req, hint)
        setClientTurn((t) => t + 1)
      }}
      combat={combat}
      combatBanner={combatUi.banner}
      combatHitChanceLine={combatUi.hitChanceLine}
      combatRollResult={combatUi.rollResult}
      onCombatPlayerAction={onCombatPlayerAction}
      onRequestCombat={onRequestCombat}
      onDmVerbSelect={(verb, hotspotId) => {
        if (!DM_VERBS.has(verb)) return false
        void runRadialToDm(verb, hotspotId)
        return true
      }}
      interactionDisabled={disabled}
    />
  )
}
