"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { ExploreStage } from "@/components/explore/explore-stage"
import { patchExploreState } from "@/app/actions/explore-state-actions"
import type { ActionResult } from "@/lib/game/explore/action-types"
import { makeHotspotPlayerAction } from "@/lib/game/explore/action-client"
import { hotspotTargetKind } from "@/lib/game/explore/hotspot-target"
import { parseExploreState, type ExplorePersistedState } from "@/lib/game/explore/parse-state"
import type { ExploreHotspot, ExploreScene } from "@/lib/game/explore/schema"
import type { RadialActionVerb } from "@/lib/game/explore/radial-actions"
import { readWorldClock } from "@/lib/game/world-clock"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ConditionContext } from "@/lib/game/explore/conditions"

const DM_VERBS = new Set<RadialActionVerb>(["inspect", "talk", "flirt", "cast"])

export type ExploreBoardMountProps = {
  sessionId: string
  scene: ExploreScene
  storyMemory: Record<string, unknown> | null | undefined
  harborLook?: string
  ancestry?: string
  allowMature: boolean
  disabled?: boolean
  className?: string
  onRequestCombat?: (hotspot: ExploreHotspot) => void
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
  className,
  onRequestCombat,
  onSubmitExploreTurn,
}: ExploreBoardMountProps) {
  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const pos = exploreState.pos[scene.locationId] ?? scene.spawns.default
  const [clientTurn, setClientTurn] = useState(0)
  const persistTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (persistTimer.current) clearTimeout(persistTimer.current)
  }, [])

  const conditionContext = useMemo((): Partial<ConditionContext> => {
    const clock = readWorldClock(storyMemory)
    const questFlags =
      storyMemory?.questFlags && typeof storyMemory.questFlags === "object"
        ? (storyMemory.questFlags as Record<string, boolean | string | number>)
        : {}
    return { time: clock.time, allowMature, questFlags }
  }, [allowMature, storyMemory])

  const schedulePersist = useCallback(
    (patch: Partial<ExplorePersistedState>) => {
      if (persistTimer.current) clearTimeout(persistTimer.current)
      persistTimer.current = setTimeout(() => {
        void patchExploreState(sessionId, patch).catch(() => undefined)
      }, 400)
    },
    [sessionId],
  )

  const buildRequest = useCallback(
    (verb: RadialActionVerb, hotspotId: string, extra?: Partial<ExploreActionRequest["action"]>): ExploreActionRequest => {
      const hotspot = scene.hotspots.find((h) => h.id === hotspotId)
      const action = makeHotspotPlayerAction({
        sessionId,
        source: "radial",
        verb,
        hotspotId,
        kind: hotspot ? hotspotTargetKind(hotspot) : "object",
        clientTurn,
      })
      return {
        action: { ...action, ...extra },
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
    (hotspotId: string) => {
      const avatar = exploreState.pos[scene.locationId] ?? pos
      schedulePersist({
        pos: { ...exploreState.pos, [scene.locationId]: avatar },
      })
      void hotspotId
    },
    [exploreState.pos, pos, scene.locationId, schedulePersist],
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
      composerFocused={false}
      onArriveAtHotspot={onArriveAtHotspot}
      onActionResult={onActionResult}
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