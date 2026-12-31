"use client"

import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { DialoguePanel } from "@/components/world2d/dialogue-panel"
import { boardPortraitSrc } from "@/components/game/board-cartoon-portraits"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import {
  buildNpcDialogueRequest,
  isQuestStartGreeting,
  type NpcDialogueResponse,
} from "@/lib/world2d/npc/dialogue-request"
import { showGreetingBeforeNarrator } from "@/lib/world2d/npc/show-greeting"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"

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
import type { LocationId } from "@/lib/game/locations"
import {
  resolveActiveExploreScene,
  storyMemoryBoardLocationId,
} from "@/lib/game/explore/sync-board-scene"

const DM_VERBS = new Set<RadialActionVerb>(["inspect", "talk", "flirt", "cast"])

export type ExploreBoardMountProps = {
  sessionId: string
  scene: ExploreScene
  /** Full catalog so the board can follow story memory / travel without a full page reload. */
  scenesByLocationId?: Record<string, ExploreScene>
  storyMemory: Record<string, unknown> | null | undefined
  harborLook?: string
  ancestry?: string
  allowMature: boolean
  disabled?: boolean
  persistProgress?: boolean
  className?: string
  playerGold?: number
  composerFocused?: boolean
  onViewModeChange?: (mode: "explore" | "read") => void
  viewMode?: "explore" | "read"
  hideSceneChrome?: boolean
  onSubmitExploreTurn: (payload: ExploreActionRequest, hint: string) => Promise<void>
}

export function ExploreBoardMount({
  sessionId,
  scene,
  scenesByLocationId,
  storyMemory,
  harborLook,
  ancestry,
  allowMature,
  disabled = false,
  persistProgress = true,
  className,
  playerGold,
  composerFocused = false,
  onViewModeChange,
  viewMode,
  hideSceneChrome = false,
  onSubmitExploreTurn,
}: ExploreBoardMountProps) {
  const [travelSceneId, setTravelSceneId] = useState<LocationId | null>(null)
  const activeScene = useMemo(
    () => resolveActiveExploreScene(scene, storyMemory, scenesByLocationId, travelSceneId),
    [scene, scenesByLocationId, storyMemory, travelSceneId],
  )
  const exploreState = useMemo(() => parseExploreState(storyMemory?.explore), [storyMemory])
  const pos = exploreState.pos[activeScene.locationId] ?? activeScene.spawns.default

  useEffect(() => {
    if (!travelSceneId) return
    const memoryId = storyMemoryBoardLocationId(storyMemory, scene.locationId)
    if (memoryId === travelSceneId || activeScene.locationId === travelSceneId) {
      setTravelSceneId(null)
    }
  }, [activeScene.locationId, scene.locationId, storyMemory, travelSceneId])
  const [authoredTalk, setAuthoredTalk] = useState<{
    context: NpcTalkContext
    text: string
  } | null>(null)
  const talkSeq = useRef(0)
  const questTalkPending = useRef(false)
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
    () => conditionsForLocation(activeScene, storyMemory, allowMature),
    [activeScene, allowMature, storyMemory],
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
      const hotspot = activeScene.hotspots.find((h) => h.id === hotspotId)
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
        locationId: activeScene.locationId,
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
    [activeScene, clientTurn, conditionContext, exploreState, sessionId],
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
        pos: { ...exploreState.pos, [activeScene.locationId]: position },
      })
    },
    [activeScene.locationId, exploreState.pos, schedulePersist],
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

  const talkToNpc = useCallback(
    async (hotspotId: string) => {
      if (disabled || questTalkPending.current) return
      const seq = ++talkSeq.current
      const hotspot = activeScene.hotspots.find((h) => h.id === hotspotId)
      const npcId = hotspot?.refId || hotspotId
      const request = buildNpcDialogueRequest({
        npcId,
        mapId: activeScene.locationId,
        locationId: activeScene.locationId,
        memory: storyMemory,
      })
      let authored: NpcDialogueResponse = null
      try {
        authored = await getWorld2dNpcDialogue(request)
      } catch {
        authored = null
      }
      if (seq !== talkSeq.current || questTalkPending.current) return
      if (isQuestStartGreeting(authored)) {
        const context = buildNpcTalkContext({
          npcId,
          mapId: activeScene.locationId,
          locationId: activeScene.locationId,
          memory: storyMemory,
          hotspotId,
        })
        questTalkPending.current = true
        try {
          showGreetingBeforeNarrator(() => setAuthoredTalk({ context, text: authored.text }))
          if (disabled) return
          const req = buildRequest("talk", hotspotId)
          await onSubmitExploreTurn({ ...req, authoredGreetingId: authored.id }, `I talk to ${context.name}.`)
          setClientTurn((t) => t + 1)
        } finally {
          questTalkPending.current = false
        }
        return
      }
      if (authored?.text?.trim()) {
        const context = buildNpcTalkContext({
          npcId,
          mapId: activeScene.locationId,
          locationId: activeScene.locationId,
          memory: storyMemory,
          hotspotId,
        })
        setAuthoredTalk({ context, text: authored.text })
        return
      }
      setAuthoredTalk(null)
      await runRadialToDm("talk", hotspotId)
    },
    [activeScene, buildRequest, disabled, onSubmitExploreTurn, runRadialToDm, storyMemory],
  )

  const runEnemyTurns = useCallback(
    (phase: ExploreCombatPhase) => {
      const actor = phase.fighters.find((f) => f.id === phase.order[phase.turnIndex])
      if (!actor || actor.team !== "enemy" || phase.status !== "active") return
      const er = resolveExploreCombatEnemyTurn(phase, activeScene.walkable)
      const next = er.combat ?? phase
      setCombat(next.status === "active" ? next : null)
      setCombatUi({ banner: er.ui?.banner ?? er.narrationHint, hitChanceLine: er.roll?.label, rollResult: er.roll })
      persistCombat(next)
      if (next.status === "active") {
        window.setTimeout(() => runEnemyTurns(next), 400)
      }
    },
    [activeScene.walkable, persistCombat],
  )

  const onCombatPlayerAction = useCallback(
    (action: PlayerAction) => {
      if (!combat) return
      const contentMode = allowMature ? "mature" : "standard"
      const res = resolveExploreCombatAction({ action, combat, contentMode }, activeScene.walkable)
      const next = res.combat ?? combat
      const active = next.status === "active" ? next : null
      setCombat(active)
      setCombatUi({
        banner: res.ui?.banner ?? res.narrationHint,
        hitChanceLine: res.roll?.label,
        rollResult: res.roll,
      })
      persistCombat(next)
      if (active) {
        window.setTimeout(() => runEnemyTurns(active), 300)
      }
    },
    [activeScene.walkable, allowMature, combat, persistCombat, runEnemyTurns],
  )

  const onRequestCombat = useCallback(
    (hotspot: ExploreHotspot) => {
      if (disabled || combat) return
      const cell = normToWalkCell(pos.x, pos.y)
      const input = combatStartFromHotspot({
        sessionId,
        scene: activeScene,
        hotspot,
        clientTurn,
        seed: `${sessionId}-${clientTurn}-${hotspot.id}`,
        playerCell: cell,
      })
      if (!input) return
      const { combat: started } = startExploreCombat(input, activeScene)
      setCombat(started)
      setCombatUi({ banner: started.status === "active" ? undefined : undefined })
      persistCombat(started)
      setClientTurn((t) => t + 1)
      window.setTimeout(() => runEnemyTurns(started), 300)
    },
    [activeScene, clientTurn, combat, disabled, persistCombat, pos.x, pos.y, runEnemyTurns, sessionId],
  )

  return (
    <>
    <ExploreStage
      key={activeScene.locationId}
      className={className}
      scene={activeScene}
      sessionId={sessionId}
      timeOfDay={conditionContext.time}
      initialPosition={pos}
      harborLook={harborLook}
      ancestry={ancestry}
      conditionContext={conditionContext}
      initialTakenLoot={exploreState.takenLoot}
      initialShops={exploreState.shops}
      composerFocused={composerFocused}
      playerGold={playerGold}
      onViewModeChange={onViewModeChange}
      viewMode={viewMode}
      hideSceneChrome={hideSceneChrome}
      onArriveAtHotspot={onArriveAtHotspot}
      onActionResult={onActionResult}
      onTravel={async (exit, actionId, departure) => {
        if (disabled || combat?.status === "active") return
        const req = buildRequest("travel", exit.hotspotId, actionId)
        // The travel turn carries the last approach. Don't replay a stale patch after arrival.
        if (persistTimer.current) clearTimeout(persistTimer.current)
        persistTimer.current = null
        req.exploreState = { ...pending.current, pos: { [activeScene.locationId]: departure } }
        pending.current = {}
        setTravelSceneId(exit.to as LocationId)
        const hint = buildExploreCanonicalSentence(activeScene, req.action)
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
        if (verb === "talk") {
          void talkToNpc(hotspotId)
          return true
        }
        void runRadialToDm(verb, hotspotId)
        return true
      }}
      interactionDisabled={disabled}
    />
    <DialoguePanel
      open={Boolean(authoredTalk)}
      context={authoredTalk?.context ?? null}
      body={authoredTalk?.text}
      portraitSrc={authoredTalk?.context.npcId ? boardPortraitSrc(authoredTalk.context.npcId) || null : null}
      onClose={() => setAuthoredTalk(null)}
    />
    </>

  )
}
