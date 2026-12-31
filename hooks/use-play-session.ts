"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { toast } from "sonner"
import {
  getGameEvents,
  prepareGameStoryOpening,
} from "@/app/actions/game-engine-actions"
import {
  getSessionStoryMemory,
  pauseGameSession,
  resumeGameSession,
  setMatureCraft,
  setSessionContentMode,
} from "@/app/actions/game-actions"
import {
  dropInventoryItem,
  giveStoryItem,
  setItemEquipped,
  useInventoryItem as consumeInventoryItem,
  useStoryItem as consumeStoryItem,
} from "@/app/actions/inventory-actions"
import { restoreCourtRecord } from "@/app/actions/tideglass-actions"
import { getWorld2dNpcDialogue } from "@/app/actions/world2d-dialogue-actions"
import { sanitizePlayerAction } from "@/components/story/sanitize-story"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import { getAudioDirector } from "@/lib/audio/director"
import { useGameData } from "@/hooks/useGameData"
import { useGameEvents } from "@/hooks/useGameEvents"
import { invokeServerAction, isStaleDeployClientError, tryAutoReloadForStaleDeploy } from "@/lib/client/stale-deploy"
import {
  contentModeErrorMessage,
  DEFAULT_MATURE_CRAFT,
  STORY_INIT_FAILED,
  type MatureCraft,
} from "@/lib/ai/content-mode"
import { readDmStream } from "@/lib/ai/read-dm-stream"
import { GUEST_TURN_CAP } from "@/lib/billing/guest-turn-cap"
import {
  SPEND_BREAKER_FREE_MESSAGE,
  SPEND_BREAKER_GLOBAL_MESSAGE,
} from "@/lib/billing/spend-breaker-math"
import { isTransportTurnFailure, clearComposerDraft, loadComposerDraft } from "@/lib/game/composer-draft"
import { decodeNarrationMessage } from "@/lib/game/dm-choices"
import { countNarrationEvents, latestEventCursor, shouldClearStreamedNarration } from "@/lib/game/events"
import { clearFailedTurn, loadFailedTurn, saveFailedTurn } from "@/lib/game/failed-turn"
import { hotspotTurnRequest, lockedHotspotReason, talkTurnRequest } from "@/lib/game/play/hotspot-turn"
import { combatGearFromInventory, combatPlayerFromRow, combatSpellsFromPlayer, enemyTemplateFromScene } from "@/lib/game/play/combat-bridge"

function combatErrorMessage(err: unknown, fallback: string): string {
  const message = err instanceof Error ? err.message : ""
  if (message === "NO_ENCOUNTER") return "No fight is waiting here."
  if (message === "COMBAT_ACTIVE") return "A fight is already underway."
  if (message === "COMBAT_UNAVAILABLE") return "Combat could not start."
  if (message === "ENCOUNTER_CLEARED") return "That fight is already finished."
  if (message === "NOT_YOUR_TURN") return "It's not your turn yet — wait for your party member to finish their action."
  if (message === "STALE_COMBAT") return "The fight moved on. Try that action again."
  return message || fallback
}
import {
  interactTargetFromStageId,
  routeWorldInteract,
} from "@/lib/game/play/world-interact"
import {
  worldActorsFromScene,
  worldLevelFromScene,
  worldTimeOfDay,
  worldWeather,
} from "@/lib/game/play/world-stage-model"
import type { Exit, InteractTarget } from "@/lib/world3d/types"
import { readRegisteredCombat } from "@/lib/game/combat/persist"
import { sceneStageCombatFromEncounter } from "@/lib/game/combat/stage"
import type { CombatActionRequest, CombatEncounter } from "@/lib/game/combat/types"
import {
  actRegisteredCombatTurn,
  startRegisteredCombatTurn,
} from "@/app/actions/registered-combat-actions"
import { portForLocation } from "@/lib/game/arrival"
import { lookupByLocationId } from "@/lib/game/location-id"
import { readOpeningChoices } from "@/lib/game/opening-choice-source"
import { openingForHarborPort } from "@/lib/game/opening-pipeline"
import {
  latestPlayableChoices,
  openingNarrationReady,
  sessionTurnCount,
  storyEntriesFromEvents,
} from "@/lib/game/play/story-feed-model"
import {
  clockFromMemory,
  playLocationId,
  playPlaceLabel,
  stageCombatFromEnemy,
  stageHotspotsFromScene,
  stageSpeakerFromMemory,
  type StageTalkTarget,
} from "@/lib/game/play/stage-model"
import { buildMapTravelExploreRequest } from "@/lib/game/explore/map-travel-action"
import { mapTravelFailureMessage } from "@/lib/game/explore/map-drawer-travel"
import type { MapTravelResult } from "@/lib/game/explore/map-drawer-types"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import { resolveLocationId, type LocationId } from "@/lib/game/locations"
import { isPlayerMuted, JOIN_AGE_GATE_MESSAGE, PARTY_HOST_OUT_OF_TURNS, PARTY_MUTED_MESSAGE } from "@/lib/game/party-gate"
import { clearPendingTurn, loadPendingTurn, newClientActionId, savePendingTurn } from "@/lib/game/pending-turn"
import { rollTurn } from "@/lib/game/roll-turn"
import { projectHarborOpeningView } from "@/lib/game/play/harbor-opening-view"
import { savedScene } from "@/lib/game/saved-scene"
import { parseStoryMemory, type StoryMemory } from "@/lib/game/story-memory"
import { isTideComplete, readTide, tideView } from "@/lib/game/tideglass"
import { worldView } from "@/lib/game/world-view"
import { buildNpcTalkContext } from "@/lib/world2d/npc/context"
import { buildNpcDialogueRequest, isQuestStartGreeting } from "@/lib/world2d/npc/dialogue-request"
import type { NpcTalkContext } from "@/lib/world2d/npc/context"
import type { GameSession, Player } from "@/lib/types"
import { choicesFromLines } from "@/components/story/choice-paths"

function lastNarrationFromEvents(
  rows: { event_type?: string; message?: string }[],
): string {
  for (let i = rows.length - 1; i >= 0; i -= 1) {
    const event = rows[i]
    if (event?.event_type !== "narration" || !event.message) continue
    const text = decodeNarrationMessage(event.message).narration.trim()
    if (text) return text
  }
  return ""
}

function draftStorage(): Storage | null {
  try {
    return typeof window !== "undefined" ? window.localStorage : null
  } catch {
    return null
  }
}

export type PlaySessionInput = {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
  isGuest?: boolean
  exploreScenesByLocationId?: Record<string, ExploreScene>
  harborDraft?: string
  onGuestTurnSettled?: () => void
  onGuestTurnSent?: () => void
  onGuestTurnLimit?: () => void
  guestTurnsUsed?: number
}

export function usePlaySession({
  session: initialSession,
  currentPlayer: initialPlayer,
  isGuest = false,
  exploreScenesByLocationId,
  harborDraft,
  onGuestTurnSettled,
  onGuestTurnSent,
  onGuestTurnLimit,
  guestTurnsUsed = 0,
}: PlaySessionInput) {
  const router = useRouter()
  const gameSettings = useGameSettingsSafe()
  const nsfwMode = gameSettings.matureMode
  const setNsfwMode = gameSettings.setMatureMode
  const {
    currentPlayer,
    allPlayers,
    events,
    inventory,
    currentLocation,
    setCurrentLocation,
    loadGameData,
    loadGameDataRef,
  } = useGameData(initialSession.id, initialPlayer, [])

  const [storyMemory, setStoryMemory] = useState<StoryMemory | null>(
    () => parseStoryMemory(initialSession.story_memory) ?? null,
  )
  const [isInitializing, setIsInitializing] = useState(true)
  const [isSending, setIsSending] = useState(false)
  const [streamingNarration, setStreamingNarration] = useState<string | null>(null)
  const [optimisticAction, setOptimisticAction] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [quotaExceeded, setQuotaExceeded] = useState(false)
  const [failedAction, setFailedAction] = useState<{ text: string; uncertain: boolean } | null>(null)
  const [composerSeed, setComposerSeed] = useState(harborDraft ?? "")
  const [showAgeVerification, setShowAgeVerification] = useState(false)
  const [modeBusy, setModeBusy] = useState(false)
  const [isExiting, setIsExiting] = useState(false)
  const [exitFailed, setExitFailed] = useState(false)
  const [currentTurnPlayerId, setCurrentTurnPlayerId] = useState<string | null>(
    initialSession.current_turn_player_id ?? null,
  )
  const [dialogue, setDialogue] = useState<{
    context: NpcTalkContext
    body?: string
    portraitSrc?: string | null
  } | null>(null)
  const [activeTalk, setActiveTalk] = useState<StageTalkTarget | null>(null)
  const initAttempted = useRef(false)
  const sendInFlight = useRef(false)
  const narrationBaseline = useRef<number | null>(null)
  const abortRef = useRef<AbortController | null>(null)
  const clientTurn = useRef(0)

  const readerMemory = useMemo(() => {
    if (!storyMemory) return null
    const saved = savedScene(storyMemory, currentPlayer.location, initialSession.max_players)
    if (initialSession.max_players !== 1) return saved
    const place = currentLocation || currentPlayer.location || "Harbor Docks"
    const boardId = playLocationId(saved as unknown as Record<string, unknown>, place)
    const boardLabel = playPlaceLabel(boardId, place)
    return projectHarborOpeningView(saved, currentPlayer.location, boardLabel)
  }, [storyMemory, currentPlayer.location, currentLocation, initialSession.max_players])
  const memoryRecord = readerMemory as unknown as Record<string, unknown> | null
  const locationId = playLocationId(memoryRecord, currentLocation)
  const exploreScene = locationId
    ? lookupByLocationId(exploreScenesByLocationId, locationId)
    : undefined
  const allowMature = initialSession.content_mode === "mature" && nsfwMode
  const clock = clockFromMemory(memoryRecord)
  const weather =
    (memoryRecord?.atmosphere as { weather?: string } | undefined)?.weather ??
    (typeof memoryRecord?.weather === "string" ? memoryRecord.weather : "clear")
  const sceneView = useMemo(
    () => worldView(events, currentLocation, storyMemory, currentPlayer.id),
    [events, currentLocation, storyMemory, currentPlayer.id],
  )
  const registeredCombat = readRegisteredCombat(memoryRecord)
  const [finishedCombat, setFinishedCombat] = useState<CombatEncounter | null>(null)
  const combatEncounter = registeredCombat ?? finishedCombat
  const inCombat = Boolean(
    combatEncounter?.status === "active" ||
      (sceneView.enemy && sceneView.event !== "victory" && sceneView.event !== "defeat"),
  )
  const check = useMemo(() => rollTurn(events), [events])
  const isWaitingForRoll = Boolean(check)
  const muted = isPlayerMuted(currentPlayer.conditions)
  const isMultiplayer = (initialSession.max_players ?? 1) > 1 && allPlayers.length > 1
  const isMyTurn = !currentTurnPlayerId || currentTurnPlayerId === currentPlayer.id
  const turnPlayer = currentTurnPlayerId
    ? allPlayers.find((player) => player.id === currentTurnPlayerId)
    : null
  const soloCourt = initialSession.max_players === 1 && Boolean(initialSession.story_memory?.tideglass)
  const harbor = useMemo(() => {
    if (!soloCourt || initialSession.story_memory?.starterScenarioId !== "sunken-court") return
    const saved = readTide(initialSession.story_memory.tideglass)
    return saved && !isTideComplete(saved) ? tideView(saved) : undefined
  }, [soloCourt, initialSession.story_memory])

  const refreshMemory = useCallback(async () => {
    const raw = await getSessionStoryMemory(initialSession.id).catch(() => null)
    if (raw) setStoryMemory(parseStoryMemory(raw) ?? null)
  }, [initialSession.id])

  useEffect(() => {
    loadGameDataRef.current = () => {
      void loadGameData()
    }
  }, [loadGameData, loadGameDataRef])

  useEffect(() => {
    setNsfwMode(initialSession.content_mode === "mature")
  }, [initialSession.content_mode, setNsfwMode])

  useEffect(() => {
    const loaded = harborDraft ?? loadComposerDraft(draftStorage(), initialSession.id) ?? ""
    setComposerSeed(loaded)
    const failed = loadFailedTurn(draftStorage(), initialSession.id)
    setFailedAction(failed ? { text: failed.text, uncertain: failed.uncertain } : null)
  }, [harborDraft, initialSession.id])

  useEffect(() => {
    if (failedAction?.text.trim()) {
      saveFailedTurn(draftStorage(), initialSession.id, failedAction)
      return
    }
    clearFailedTurn(draftStorage(), initialSession.id)
  }, [failedAction, initialSession.id])

  const streamOpening = useCallback(async () => {
    narrationBaseline.current = countNarrationEvents(events)
    setStreamingNarration("")
    try {
      const response = await fetch("/api/dm/stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ sessionId: initialSession.id, opening: true }),
      })
      await readDmStream(response, (text) => setStreamingNarration(text))
      await loadGameData()
      await refreshMemory()
      setStreamingNarration(null)
    } catch (err) {
      if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
      setStreamingNarration(null)
      const message = err instanceof Error ? err.message : ""
      if (message !== STORY_INIT_FAILED) setError("The narrator couldn’t connect. Your adventure is saved.")
    }
  }, [events, initialSession.id, loadGameData, refreshMemory])

  useEffect(() => {
    if (initAttempted.current) return
    initAttempted.current = true
    const initGame = async () => {
      setIsInitializing(true)
      try {
        if (initialSession.status === "paused") await resumeGameSession(initialSession.id)
        let record = parseStoryMemory(initialSession.story_memory)?.courtRecord
        if (soloCourt && !harbor && !record) {
          record = await restoreCourtRecord(initialSession.id)
          setStoryMemory((prev) => (prev ? { ...prev, courtRecord: record } : prev))
        }
        const existingEvents = await getGameEvents(initialSession.id)
        const hasNarration = existingEvents.some(
          (event) =>
            event.event_type === "narration" &&
            decodeNarrationMessage(event.message).narration.trim().length > 0,
        )
        if (harbor) {
          await invokeServerAction(() => prepareGameStoryOpening(initialSession.id))
          await refreshMemory()
        } else if (!hasNarration && (!record || record.stage === "invited")) {
          const prep = await invokeServerAction(() => prepareGameStoryOpening(initialSession.id))
          if (!prep.hasOpening) {
            await streamOpening()
            return
          }
        }
        await loadGameData()
        await refreshMemory()
      } catch (err) {
        if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return
        const message = err instanceof Error ? err.message : ""
        if (message !== STORY_INIT_FAILED) setError("The adventure couldn’t load.")
      } finally {
        setIsInitializing(false)
      }
    }
    void initGame()
  }, [harbor, initialSession.id, initialSession.status, initialSession.story_memory, loadGameData, refreshMemory, soloCourt, streamOpening])

  const { disconnect: disconnectSse } = useGameEvents({
    sessionId: initialSession.id,
    playerToken: currentPlayer?.id || "",
    since: latestEventCursor(events),
    enabled: !isExiting && !isInitializing && Boolean(currentPlayer?.id),
    onEvent: () => loadGameDataRef.current(),
    onSync: (sync) => {
      setCurrentTurnPlayerId((sync as { currentTurnPlayerId?: string | null }).currentTurnPlayerId ?? null)
      loadGameDataRef.current()
    },
  })

  useEffect(() => {
    if (!shouldClearStreamedNarration(narrationBaseline.current, events)) return
    narrationBaseline.current = null
    setStreamingNarration(null)
    setOptimisticAction(null)
    setIsSending(false)
  }, [events])

  const applyTurnError = useCallback(
    (err: unknown, restore?: string) => {
      const message = err instanceof Error ? err.message : ""
      if (message === "GUEST_TURN_LIMIT" || message.includes("GUEST_TURN_LIMIT")) {
        clearComposerDraft(draftStorage(), initialSession.id)
        setFailedAction(null)
        setError(null)
        onGuestTurnLimit?.()
        onGuestTurnSettled?.()
        return
      }
      if (restore?.trim()) setFailedAction({ text: restore, uncertain: message !== "DM_UNAVAILABLE" })
      if (message === "CHARACTER_DEATH") setError("You fell. Your save is still here.")
      else if (message === "AI_QUOTA_EXCEEDED") {
        if (isGuest) {
          setError(null)
          onGuestTurnLimit?.()
          onGuestTurnSettled?.()
          return
        }
        if (isMultiplayer && initialSession.owner_user_id !== currentPlayer.user_id) {
          setError(PARTY_HOST_OUT_OF_TURNS)
          return
        }
        setError(null)
        setQuotaExceeded(true)
      } else if (message === "TRAVEL_NOT_READY") {
        setError("Finish the current action, fight, or check before using the tavern door.")
      } else if (message === "PARTY_MUTED") setError(PARTY_MUTED_MESSAGE)
      else if (message === "PARTY_AGE_REQUIRED") setError(JOIN_AGE_GATE_MESSAGE)
      else if (message === "AI_SPEND_BREAKER_FREE") setError(SPEND_BREAKER_FREE_MESSAGE)
      else if (message === "AI_SPEND_BREAKER_GLOBAL") setError(SPEND_BREAKER_GLOBAL_MESSAGE)
      else if (message === "NOT_YOUR_TURN") {
        setError("It's not your turn yet — wait for your party member to finish their action.")
      } else if (message === "RATE_LIMITED") {
        setError("Slow down, adventurer — too many actions in the last minute.")
      } else if (message === "DM_UNAVAILABLE") {
        setError("The Dungeon Master is catching their breath — tap Send to try again.")
      } else if (message === "AI_NOT_CONFIGURED") {
        setError(contentModeErrorMessage("AI_NOT_CONFIGURED") ?? "AI narration isn't configured.")
      } else if (message === "EXPLORE_REFUSED" || message.startsWith("EXPLORE_REFUSED:")) {
        const reason = message.startsWith("EXPLORE_REFUSED:")
          ? message.slice("EXPLORE_REFUSED:".length).trim()
          : ""
        setFailedAction(null)
        setError(reason || "That move was refused. You can try something else or travel.")
      } else if (isTransportTurnFailure(message)) {
        clearComposerDraft(draftStorage(), initialSession.id)
        setError("The road blurred for a moment. Retry when you are ready.")
      } else {
        setError(restore ? "Something went wrong. Tap Send to try again." : "Failed to process roll")
      }
    },
    [
      currentPlayer.user_id,
      initialSession.id,
      initialSession.owner_user_id,
      isGuest,
      isMultiplayer,
      onGuestTurnLimit,
      onGuestTurnSettled,
    ],
  )

  const streamTurn = useCallback(
    async (
      body: {
        action?: string
        actionId?: string
        roll?: boolean
        requestId?: string
        exploreAction?: ExploreActionRequest
      },
      restore?: string,
    ) => {
      narrationBaseline.current = countNarrationEvents(events)
      setIsSending(true)
      setError(null)
      onGuestTurnSent?.()
      setFailedAction(null)
      setStreamingNarration("")
      abortRef.current?.abort()
      const abort = new AbortController()
      abortRef.current = abort
      try {
        const response = await fetch("/api/dm/stream", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sessionId: initialSession.id, ...body }),
          signal: abort.signal,
        })
        let confirmed = false
        await readDmStream(
          response,
          (text) => setStreamingNarration(text),
          () => {
            confirmed = true
          },
        )
        if (!confirmed) {
          const rows = await getGameEvents(initialSession.id).catch(() => null)
          const landed =
            Boolean(rows) &&
            narrationBaseline.current != null &&
            countNarrationEvents(rows ?? []) > narrationBaseline.current
          if (!landed) throw new Error("DM_UNAVAILABLE")
        }
        await loadGameData()
        await refreshMemory()
        setStreamingNarration(null)
        setOptimisticAction(null)
        clearComposerDraft(draftStorage(), initialSession.id)
        clearPendingTurn(draftStorage(), initialSession.id)
        setFailedAction(null)
        onGuestTurnSettled?.()
        return true
      } catch (err) {
        if (err instanceof Error && err.name === "AbortError") return false
        if (isStaleDeployClientError(err) && tryAutoReloadForStaleDeploy()) return false
        setOptimisticAction(null)
        setStreamingNarration(null)
        const message = err instanceof Error ? err.message : ""
        const landed = await getGameEvents(initialSession.id)
          .then(
            (rows) =>
              narrationBaseline.current != null &&
              countNarrationEvents(rows) > narrationBaseline.current,
          )
          .catch(() => false)
        if (landed) {
          await loadGameData()
          await refreshMemory()
          setFailedAction(null)
          setError(null)
          onGuestTurnSettled?.()
          return true
        }
        await loadGameData()
        await refreshMemory()
        if (message === "GUEST_TURN_LIMIT" || message.includes("GUEST_TURN_LIMIT")) {
          applyTurnError(err, restore)
          return false
        }
        applyTurnError(err, restore)
        return false
      } finally {
        if (abortRef.current === abort) abortRef.current = null
        if (narrationBaseline.current != null) setIsSending(false)
        onGuestTurnSettled?.()
      }
    },
    [applyTurnError, events, initialSession.id, loadGameData, onGuestTurnSent, onGuestTurnSettled, refreshMemory],
  )

  const sendAction = useCallback(
    async (raw: string, exploreAction?: ExploreActionRequest) => {
      if (muted) {
        setError(PARTY_MUTED_MESSAGE)
        return false
      }
      if (!isMyTurn) {
        setError("It's not your turn yet — wait for your party member to finish their action.")
        return false
      }
      if (isWaitingForRoll) {
        setError("Finish the check above to continue your story.")
        return false
      }
      const action = sanitizePlayerAction(raw).trim()
      if (!action || isSending || isInitializing || sendInFlight.current) return false
      sendInFlight.current = true
      const pending = loadPendingTurn(draftStorage(), initialSession.id)
      const actionId = pending?.text === action ? pending.actionId : newClientActionId()
      savePendingTurn(draftStorage(), initialSession.id, { actionId, text: action, uncertain: false })
      setOptimisticAction(action)
      setComposerSeed("")
      try {
        return await streamTurn({ action, actionId, exploreAction }, action)
      } finally {
        sendInFlight.current = false
      }
    },
    [initialSession.id, isInitializing, isMyTurn, isSending, isWaitingForRoll, muted, streamTurn],
  )

  const continueCheck = useCallback(async () => {
    if (!check || isSending) return
    getAudioDirector().emit("ui:dice")
    await streamTurn({ roll: true, requestId: check.requestId })
  }, [check, isSending, streamTurn])

  const latestNarration = useMemo(() => lastNarrationFromEvents(events), [events])

  const travelTo = useCallback(
    async (rawTo: string, mode: "walk" | "fast" = "walk"): Promise<MapTravelResult> => {
      const to = resolveLocationId(rawTo)
      setDialogue(null)
      if (!locationId || !exploreScene || !to) {
        return {
          ok: false,
          message: mapTravelFailureMessage("EXPLORE_REFUSED"),
          narration: latestNarration,
        }
      }
      const { request, hint } = buildMapTravelExploreRequest({
        sessionId: initialSession.id,
        fromLocationId: locationId,
        toLocationId: to,
        mode,
        clientTurn: clientTurn.current,
        fromScene: exploreScene,
      })
      const ok = await sendAction(hint, request)
      const rows = await getGameEvents(initialSession.id).catch(() => null)
      const narration = rows ? lastNarrationFromEvents(rows) : latestNarration
      if (!ok) {
        return {
          ok: false,
          message: mapTravelFailureMessage("TURN_UNCONFIRMED"),
          narration,
        }
      }
      clientTurn.current += 1
      if (typeof window !== "undefined") {
        window.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))
      }
      return { ok: true, locationId: to, narration }
    },
    [exploreScene, initialSession.id, latestNarration, locationId, sendAction],
  )

  const openTalk = useCallback(
    async (talk: StageTalkTarget) => {
      if (!exploreScene) {
        await sendAction(`I talk to ${talk.name}.`)
        return
      }
      setActiveTalk(talk)
      const context = buildNpcTalkContext({
        npcId: talk.npcId,
        mapId: exploreScene.locationId,
        locationId: exploreScene.locationId,
        memory: memoryRecord,
        hotspotId: talk.hotspotId,
      })
      const request = buildNpcDialogueRequest({
        npcId: talk.npcId,
        mapId: exploreScene.locationId,
        locationId: exploreScene.locationId,
        memory: memoryRecord,
      })
      let authored: Awaited<ReturnType<typeof getWorld2dNpcDialogue>> = null
      try {
        authored = await getWorld2dNpcDialogue(request)
      } catch {
        authored = null
      }
      const greetingId = isQuestStartGreeting(authored) ? authored.id : undefined
      const authoredText = authored && "text" in authored ? authored.text : undefined
      const body = authoredText?.trim() ? authoredText : undefined
      setDialogue({
        context: {
          ...context,
          authoredGreeting: isQuestStartGreeting(authored) && authoredText?.trim() ? authored : undefined,
        },
        body,
      })
      const built = talkTurnRequest({
        sessionId: initialSession.id,
        scene: exploreScene,
        talk,
        memory: memoryRecord,
        allowMature,
        clientTurn: clientTurn.current,
        authoredGreetingId: greetingId,
      })
      const ok = await sendAction(built.hint, built.request)
      if (ok) clientTurn.current += 1
    },
    [allowMature, exploreScene, initialSession.id, memoryRecord, sendAction],
  )

  const startCombat = useCallback(async () => {
    if (isSending || isInitializing) return
    setDialogue(null)
    setIsSending(true)
    setError(null)
    try {
      const result = await startRegisteredCombatTurn(initialSession.id)
      if (result.refused) setError(result.refused)
      setFinishedCombat(result.encounter.status === "active" ? null : result.encounter)
      await loadGameData()
      await refreshMemory()
    } catch (err) {
      setError(combatErrorMessage(err, "Combat could not start."))
    } finally {
      setIsSending(false)
    }
  }, [initialSession.id, isInitializing, isSending, loadGameData, refreshMemory])

  const actCombat = useCallback(
    async (action: CombatActionRequest) => {
      if (isSending || isInitializing) return
      setIsSending(true)
      setError(null)
      try {
        const result = await actRegisteredCombatTurn(initialSession.id, action)
        if (result.refused) setError(result.refused)
        setFinishedCombat(result.encounter.status === "active" ? null : result.encounter)
        await loadGameData()
        await refreshMemory()
      } catch (err) {
        setError(combatErrorMessage(err, "Combat action failed."))
      } finally {
        setIsSending(false)
      }
    },
    [initialSession.id, isInitializing, isSending, loadGameData, refreshMemory],
  )

  const runWorldCommand = useCallback(
    async (command: ReturnType<typeof routeWorldInteract>) => {
      if (command.kind === "ignore") return
      if (command.kind === "locked") {
        setError(command.reason)
        return
      }
      if (command.kind === "talk") {
        await openTalk(command.talk)
        return
      }
      if (command.kind === "combat") {
        await startCombat()
        return
      }
      if (command.kind === "travel") {
        await travelTo(command.toLocationId, "walk")
        return
      }
      if (!exploreScene) return
      const locked = lockedHotspotReason(command.hotspot)
      if (locked) {
        setError(locked)
        return
      }
      const built = hotspotTurnRequest({
        sessionId: initialSession.id,
        scene: exploreScene,
        hotspot: command.hotspot,
        memory: memoryRecord,
        allowMature,
        clientTurn: clientTurn.current,
        verb: command.verb,
      })
      const ok = await sendAction(built.hint, built.request)
      if (ok) clientTurn.current += 1
    },
    [allowMature, exploreScene, initialSession.id, memoryRecord, openTalk, sendAction, startCombat, travelTo],
  )

  const onWorldInteract = useCallback(
    async (target: InteractTarget) => {
      const talk = stageHotspotsFromScene({
        scene: exploreScene,
        memory: memoryRecord,
        allowMature,
      }).talk
      await runWorldCommand(routeWorldInteract({ target, scene: exploreScene, talk }))
    },
    [allowMature, exploreScene, memoryRecord, runWorldCommand],
  )

  const onWorldExit = useCallback(
    async (exit: Exit) => {
      await onWorldInteract({ type: "exit", exit })
    },
    [onWorldInteract],
  )

  const onHotspot = useCallback(
    async (hotspotId: string) => {
      const talk = stageHotspotsFromScene({
        scene: exploreScene,
        memory: memoryRecord,
        allowMature,
      }).talk
      const level = worldLevelFromScene({
        scene: exploreScene,
        locationId: locationId ?? "loc-harbor-docks",
        locationLabel: playPlaceLabel(locationId, currentLocation),
        timeOfDay: clockFromMemory(memoryRecord).time,
        weather: (memoryRecord?.atmosphere as { weather?: string } | undefined)?.weather ?? "clear",
        talk,
      })
      const target = interactTargetFromStageId({
        hotspotId,
        scene: exploreScene,
        talk,
        levelHotspots: level.hotspots,
        exits: level.exits,
      })
      if (!target) return
      if (isInitializing || isSending || sendInFlight.current) return
      await onWorldInteract(target)
    },
    [allowMature, currentLocation, exploreScene, isInitializing, isSending, locationId, memoryRecord, onWorldInteract],
  )

  const persistMature = useCallback(
    async (enabled: boolean) => {
      setModeBusy(true)
      try {
        const result = await setSessionContentMode(initialSession.id, enabled)
        if (!result.ok) {
          toast.error(contentModeErrorMessage(result.code) ?? "Couldn't update mature mode.")
          return
        }
        setNsfwMode(enabled)
        toast.success(
          enabled
            ? "Mature mode is on. The next narration follows it."
            : "Mature mode is off. The story stays as it was.",
        )
      } catch {
        toast.error("Couldn't confirm the narrator mode. Reload to check the saved setting.")
      } finally {
        setModeBusy(false)
      }
    },
    [initialSession.id, setNsfwMode],
  )

  const requestMature = useCallback(
    (enabled: boolean) => {
      if (enabled) {
        setShowAgeVerification(true)
        return
      }
      void persistMature(false)
    },
    [persistMature],
  )

  const confirmAgeVerification = useCallback(() => {
    setShowAgeVerification(false)
    void persistMature(true)
  }, [persistMature])

  const persistCraft = useCallback(
    async (craft: MatureCraft) => {
      const result = await setMatureCraft(initialSession.id, craft)
      if (!result.ok) {
        toast.error(contentModeErrorMessage(result.code) ?? "Couldn't update that setting.")
        return false
      }
      setStoryMemory((prev) => (prev ? { ...prev, player: { ...prev.player, craft } } : prev))
      void refreshMemory()
      return true
    },
    [initialSession.id, refreshMemory],
  )

  const saveAndExit = useCallback(async () => {
    if (isExiting) return
    if (isSending || streamingNarration !== null || isInitializing) {
      toast.message("Wait for the current turn to finish before saving.")
      return
    }
    setIsExiting(true)
    setExitFailed(false)
    disconnectSse()
    try {
      await Promise.race([
        pauseGameSession(initialSession.id),
        new Promise<never>((_, reject) => {
          window.setTimeout(() => reject(new Error("SAVE_UNCONFIRMED")), 25000)
        }),
      ])
      router.push("/")
    } catch {
      setExitFailed(true)
      setIsExiting(false)
    }
  }, [disconnectSse, initialSession.id, isExiting, isInitializing, isSending, router, streamingNarration])

  const stage = useMemo(
    () =>
      stageHotspotsFromScene({
        scene: exploreScene,
        memory: memoryRecord,
        allowMature,
      }),
    [allowMature, exploreScene, memoryRecord],
  )
  const turnCount = sessionTurnCount(events)
  const entries = (() => {
    const rows = storyEntriesFromEvents(events, optimisticAction)
    const place = playPlaceLabel(locationId, currentLocation)
    const here = (locationId ?? "").replaceAll("_", "-")
    const harborOpening = Boolean(harbor) || (initialSession.max_players === 1 && turnCount === 0)
    if (!harborOpening) return rows
    if (here && here !== "loc-harbor-docks") return rows
    const port = portForLocation(place) ?? portForLocation(locationId) ?? "quay"
    const opening = openingForHarborPort(port)
    if (rows.some((row) => row.kind === "narration" && row.text.includes(opening.scene.slice(0, 48)))) {
      return rows
    }
    return [
      {
        kind: "narration" as const,
        id: "harbor-opening",
        text: opening.sceneAndDialogue,
        speaker: { name: opening.companion },
      },
      ...rows,
    ]
  })()
  const authoredChoices = latestPlayableChoices(events)
  const choices = choicesFromLines(
    authoredChoices.length > 0
      ? authoredChoices
      : turnCount === 0
        ? readOpeningChoices(playPlaceLabel(locationId, currentLocation))
        : authoredChoices,
  )
  const guestTurnsLabel = isGuest ? `${Math.min(guestTurnsUsed, GUEST_TURN_CAP)} / ${GUEST_TURN_CAP} guest turns` : null
  const presentNpcs = useMemo(
    () => (Array.isArray(readerMemory?.scene.present) ? readerMemory.scene.present : []),
    [readerMemory],
  )
  const partyMembers = useMemo(
    () =>
      allPlayers
        .filter((player) => player.id !== currentPlayer.id)
        .map((player) => ({
          id: player.id,
          name: player.character_name || "Companion",
          characterClass: player.character_class,
        })),
    [allPlayers, currentPlayer.id],
  )
  const worldLevel = useMemo(
    () =>
      worldLevelFromScene({
        scene: exploreScene,
        locationId: locationId ?? "loc-harbor-docks",
        locationLabel: playPlaceLabel(locationId, currentLocation),
        timeOfDay: clock.time,
        weather,
        talk: stage.talk,
      }),
    [clock.time, currentLocation, exploreScene, locationId, weather, stage.talk],
  )
  const worldActors = useMemo(
    () =>
      worldActorsFromScene({
        scene: exploreScene,
        playerName: currentPlayer.character_name || "Hero",
        talk: stage.talk,
        locationId: locationId ?? "loc-harbor-docks",
        locationLabel: playPlaceLabel(locationId, currentLocation),
        playerClass: currentPlayer.character_class,
        party: partyMembers,
        present: presentNpcs,
        timeOfDay: clock.time,
        weather,
        hideEnemies:
          Boolean(registeredCombat) ||
          inCombat ||
          !enemyTemplateFromScene(exploreScene, memoryRecord, currentPlayer.level),
      }),
    [
      clock.time,
      currentLocation,
      currentPlayer.character_class,
      currentPlayer.character_name,
      currentPlayer.level,
      exploreScene,
      inCombat,
      locationId,
      memoryRecord,
      partyMembers,
      presentNpcs,
      registeredCombat,
      stage.talk,
      weather,
    ],
  )

  return {
    currentPlayer,
    allPlayers,
    events,
    inventory: inventory.filter((item) => item.player_id === currentPlayer.id),
    storyMemory: readerMemory,
    locationId,
    place: playPlaceLabel(locationId, currentLocation),
    clock,
    weather,
    stageHotspots: stage.hotspots,
    talkTargets: stage.talk,
    worldLevel,
    worldActors,
    combatSnapshot: combatPlayerFromRow(currentPlayer),
    worldTimeOfDay: worldTimeOfDay(clock.time),
    worldWeather: worldWeather(weather),
    exploreScene,
    speaker: stageSpeakerFromMemory(readerMemory, activeTalk),
    combat: combatEncounter
      ? sceneStageCombatFromEncounter(combatEncounter)
      : inCombat
        ? stageCombatFromEnemy(sceneView.enemy)
        : null,
    combatEncounter,
    combatPlayer: {
      name: currentPlayer.character_name || "Hero",
      hp: currentPlayer.hit_points,
      maxHp: currentPlayer.max_hit_points,
      ac: currentPlayer.armor_class,
      spellSlots: currentPlayer.spell_slots ?? {},
      spellSlotsMax: currentPlayer.spell_slots_max ?? {},
    },
    combatInventory: combatGearFromInventory(inventory.filter((item) => item.player_id === currentPlayer.id)),
    combatSpells: combatSpellsFromPlayer(currentPlayer),
    enemies: sceneView.foes,
    inCombat,
    combatAvailable: Boolean(enemyTemplateFromScene(exploreScene, memoryRecord, currentPlayer.level)),
    entries,
    choices,
    turnCount,
    guestTurnsLabel,
    streamingNarration,
    isInitializing,
    isSending: isSending || modeBusy,
    error,
    setError,
    quotaExceeded,
    setQuotaExceeded,
    failedAction,
    composerSeed,
    check,
    isWaitingForRoll,
    muted,
    isMultiplayer,
    isMyTurn,
    turnPlayer,
    nsfwMode,
    allowMature,
    showAgeVerification,
    setShowAgeVerification,
    confirmAgeVerification,
    requestMature,
    persistCraft,
    matureCraft: readerMemory?.player.craft ?? DEFAULT_MATURE_CRAFT,
    dialogue,
    closeDialogue: () => setDialogue(null),
    sendAction,
    continueCheck,
    travelTo,
    latestNarration,
    onHotspot,
    onWorldInteract,
    onWorldExit,
    saveAndExit,
    isExiting,
    exitFailed,
    openingReady: openingNarrationReady(events) || Boolean(harbor),
    loadGameData,
    handleToggleEquip: async (itemId: string, equipped: boolean) => {
      await setItemEquipped(initialSession.id, itemId, equipped)
      await loadGameData()
    },
    handleUseItem: async (itemId: string) => {
      await consumeInventoryItem(initialSession.id, itemId)
      await loadGameData()
    },
    handleDropItem: async (itemId: string) => {
      await dropInventoryItem(initialSession.id, itemId)
      await loadGameData()
    },
    handleStoryItemUse: async (storyItemId: string) => {
      await consumeStoryItem(initialSession.id, storyItemId)
      await loadGameData()
      await refreshMemory()
    },
    handleStoryItemGift: async (storyItemId: string, npcId: string) => {
      await giveStoryItem(initialSession.id, storyItemId, npcId)
      await loadGameData()
      await refreshMemory()
    },
    retryFailed: () => {
      if (failedAction) void sendAction(failedAction.text)
    },
    startCombat,
    actCombat,
    continueCombat: () => setFinishedCombat(null),
    guestCap: GUEST_TURN_CAP,
    guestTurnsUsed,
    isGuest,
    sessionId: initialSession.id,
    maxPlayers: initialSession.max_players,
  }
}
