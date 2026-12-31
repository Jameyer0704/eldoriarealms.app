"use client"

import { AmbienceHost } from "@/components/hud/ambience-host"
import { PlayAudioHost } from "@/components/play/play-audio-host"
import { AgeVerificationModal } from "@/components/game/age-verification-modal"
import { PlayTurnAffordance } from "@/components/game/play-turn-affordance"
import { playHeroPortraitSrc, playPartyRailMembers } from "@/lib/game/play/party-rail-model"
import { PlayComposer } from "@/components/play/play-composer"
import {
  MapDrawerSlot,
  PlayCharacterDrawer,
  PlayInventoryDrawer,
  PlayJournalDrawer,
  PlaySettingsDrawer,
} from "@/components/play/play-drawers"
import { NpcDialogueOverlay } from "@/components/play/npc-dialogue-overlay"
import { PlayStoryColumn } from "@/components/play/play-story-column"
import play from "@/components/play/play.module.css"
import { GameShell } from "@/components/shell/game-shell"
import { PlayUpgradeSheet } from "@/components/play/play-upgrade-sheet"
import { getAudioDirector } from "@/lib/audio/director"
import { StageSlot } from "@/components/play/stage-slot"
import { useGameSettingsSafe } from "@/contexts/game-settings"
import { usePlaySession } from "@/hooks/use-play-session"
import { formatGoldLabel } from "@/lib/game/gold-label"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { RomanceStage } from "@/lib/game/bonds/types"
import type { GameSession, Player } from "@/lib/types"
import { useMemo } from "react"

interface GameBoardProps {
  onQuest?: (draft: string) => void
  harborDraft?: string
  destination?: string
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
  isGuest?: boolean
  canPublishShareMoment?: boolean
  playStreak?: number
  usPurchasesAllowed?: boolean
  exploreScenesByLocationId?: Record<string, ExploreScene>
  onGuestTurnSettled?: () => void
  onGuestTurnSent?: () => void
  onGuestTurnLimit?: () => void
  guestTurnsUsed?: number
  guestSavePromptDismissed?: boolean
}

export function GameBoard({
  harborDraft,
  session,
  currentPlayer,
  allPlayers,
  isGuest = false,
  usPurchasesAllowed = true,
  exploreScenesByLocationId,
  onGuestTurnSettled,
  onGuestTurnSent,
  onGuestTurnLimit,
  guestTurnsUsed = 0,
}: GameBoardProps) {
  const playSession = usePlaySession({
    session,
    currentPlayer,
    allPlayers,
    isGuest,
    exploreScenesByLocationId,
    harborDraft,
    onGuestTurnSettled,
    onGuestTurnSent,
    onGuestTurnLimit,
    guestTurnsUsed,
  })
  const settings = useGameSettingsSafe()
  const bondStages = useMemo(() => {
    const stages: Record<string, RomanceStage> = {}
    const memory = playSession.storyMemory
    if (!memory) return stages
    for (const row of [...memory.companions, ...memory.npcs]) {
      stages[row.id] = row.stage ?? "stranger"
    }
    return stages
  }, [playSession.storyMemory])

  const busy =
    playSession.isSending ||
    playSession.isInitializing ||
    playSession.isWaitingForRoll ||
    playSession.muted ||
    !playSession.isMyTurn
  const lock = playSession.isWaitingForRoll
    ? { message: "Finish the check above to continue your story." }
    : !playSession.isMyTurn
      ? { message: "Wait for your party member to finish their action." }
      : playSession.muted
        ? { message: "The host has muted you. You can still read the story." }
        : null
  const memoryRecord = playSession.storyMemory as unknown as Record<string, unknown> | null
  const heroSrc = playHeroPortraitSrc(playSession.currentPlayer)
  const partyMembers = useMemo(
    () =>
      playPartyRailMembers({
        currentPlayer: playSession.currentPlayer,
        allPlayers: playSession.allPlayers,
        talkTargets: playSession.talkTargets,
        heroSrc,
      }),
    [heroSrc, playSession.allPlayers, playSession.currentPlayer, playSession.talkTargets],
  )

  return (
    <>
      <AmbienceHost />
      <PlayAudioHost locationId={playSession.locationId} weather={playSession.weather} timeOfDay={playSession.clock.time} inCombat={playSession.inCombat} combatEncounter={playSession.combatEncounter} streaming={Boolean(playSession.streamingNarration)} turnCount={playSession.turnCount} />
      <AgeVerificationModal open={playSession.showAgeVerification} onOpenChange={playSession.setShowAgeVerification} onConfirm={playSession.confirmAgeVerification} />
      <PlayUpgradeSheet sessionId={playSession.sessionId} isGuest={isGuest} busy={busy || Boolean(playSession.streamingNarration)} quotaExceeded={playSession.quotaExceeded} usPurchasesAllowed={usPurchasesAllowed} onQuotaExceededHandled={() => playSession.setQuotaExceeded(false)} />
      <GameShell
        headerModel={{
          heroName: playSession.currentPlayer.character_name || "Hero",
          heroSrc: heroSrc || undefined,
          place: playSession.place,
          hp: `${playSession.currentPlayer.hit_points}/${playSession.currentPlayer.max_hit_points} HP`,
          gold: formatGoldLabel(playSession.currentPlayer.gold),
        }}
        partyMembers={partyMembers}
        dialogueOpen={Boolean(playSession.dialogue)}
        inCombat={playSession.inCombat}
        onDialogueOpenChange={(open) => {
          if (!open) playSession.closeDialogue()
        }}
        help={
          <div className={play.helpBody}>
            <h2>How a turn works</h2>
            <p>Pick a choice or type your own action. Risky moments roll a d20. Hit Points measure harm. Some roads open later in the story.</p>
          </div>
        }
        dialogue={playSession.dialogue ? <NpcDialogueOverlay context={playSession.dialogue.context} body={playSession.dialogue.body} onClose={playSession.closeDialogue} /> : null}
        stage={
          <StageSlot
            locationId={playSession.locationId ?? "loc_harbor_docks"}
            locationLabel={playSession.place}
            timeOfDay={playSession.clock.time}
            weather={playSession.weather}
            speaker={playSession.speaker}
            hotspots={playSession.stageHotspots}
            combat={playSession.combat}
            scene={playSession.exploreScene}
            talk={playSession.talkTargets}
            level={playSession.worldLevel}
            actors={playSession.worldActors}
            worldTimeOfDay={playSession.worldTimeOfDay}
            worldWeather={playSession.worldWeather}
            combatEncounter={playSession.combatEncounter}
            combatSnapshot={playSession.combatSnapshot}
            combatInventory={playSession.combatInventory}
            combatSpells={playSession.combatSpells}
            playerClass={playSession.currentPlayer.character_class}
            onInteract={(target) => void playSession.onWorldInteract(target)}
            onExit={(exit) => void playSession.onWorldExit(exit)}
            onHotspot={(id) => void playSession.onHotspot(id)}
            onCombatAction={(action) => void playSession.actCombat(action)}
            onStartCombat={() => void playSession.startCombat()}
            canStartCombat={!playSession.combatEncounter && Boolean(playSession.combatAvailable)}
          />
        }
        story={
          <PlayStoryColumn
            entries={playSession.entries}
            choices={playSession.choices}
            streamingText={playSession.streamingNarration}
            turnCount={playSession.turnCount}
            guestMeter={playSession.guestTurnsLabel}
            error={playSession.error}
            busy={busy}
            inCombat={playSession.inCombat}
            enemies={playSession.enemies}
            combatEncounter={playSession.combatEncounter}
            combatPlayer={playSession.combatPlayer}
            combatInventory={playSession.combatInventory}
            combatSpells={playSession.combatSpells}
            onChoice={(choice) => {
              getAudioDirector().emit("ui:choice")
              void playSession.sendAction(choice.text)
            }}
            onCombatAction={(action) => void playSession.sendAction(action)}
            onRegisteredCombatAction={(action) => void playSession.actCombat(action)}
            onCombatContinue={playSession.continueCombat}
            onDismissError={() => playSession.setError(null)}
          />
        }
        composer={
          <div className={play.composerStack}>
            <PlayTurnAffordance
              isMultiplayer={playSession.isMultiplayer && Boolean(playSession.turnPlayer)}
              isMyTurn={playSession.isMyTurn}
              turnPlayerName={playSession.turnPlayer?.character_name}
              turnBusy={playSession.isSending}
              streaming={Boolean(playSession.streamingNarration)}
              muted={playSession.muted}
            />
            {playSession.check ? (
              <div className={play.rollBar}>
                <span>
                  {playSession.check.saved
                    ? `Saved · ${playSession.check.saved.data.total}`
                    : `${playSession.check.request.purpose ?? "Check"} · roll to continue`}
                </span>
                <button
                  type="button"
                  disabled={playSession.isSending}
                  onClick={() => void playSession.continueCheck()}
                >
                  {playSession.check.saved ? "Continue story" : "Roll & continue"}
                </button>
              </div>
            ) : null}
            {playSession.failedAction ? (
              <div className={play.retryRow}>
                <button type="button" onClick={playSession.retryFailed} disabled={playSession.isSending}>
                  Retry action
                </button>
              </div>
            ) : null}
            <PlayComposer
              sessionId={playSession.sessionId}
              seed={playSession.composerSeed}
              busy={playSession.isSending || playSession.isInitializing}
              disabled={busy}
              lock={lock}
              onSend={(text) => void playSession.sendAction(text)}
            />
          </div>
        }
        drawers={{
          map: (
            <MapDrawerSlot
              locationId={playSession.locationId}
              memory={memoryRecord}
              blocked={busy}
              blockedMessage={lock?.message}
              narration={playSession.latestNarration}
              onTravel={(to) => playSession.travelTo(to, "walk")}
            />
          ),
          inventory: (
            <PlayInventoryDrawer
              items={playSession.inventory}
              gold={playSession.currentPlayer.gold}
              locationId={playSession.locationId}
              memory={memoryRecord}
              bondStages={bondStages}
              disabled={busy}
              onToggleEquip={(itemId, equipped) => void playSession.handleToggleEquip(itemId, equipped)}
              onUseItem={(itemId) => void playSession.handleUseItem(itemId)}
              onDropItem={(itemId) => void playSession.handleDropItem(itemId)}
              onStoryItemUse={playSession.handleStoryItemUse}
              onStoryItemGift={playSession.handleStoryItemGift}
            />
          ),
          character: <PlayCharacterDrawer player={playSession.currentPlayer} sessionId={playSession.sessionId} onAppearanceSaved={() => void playSession.loadGameData()} />,
          journal: <PlayJournalDrawer memory={playSession.storyMemory} />,
          settings: (
            <PlaySettingsDrawer
              sessionId={playSession.sessionId}
              mature={playSession.nsfwMode}
              craft={playSession.matureCraft}
              guest={isGuest}
              solo={session.max_players === 1}
              disabled={playSession.isSending || playSession.isInitializing}
              onMatureChange={playSession.requestMature}
              onNarratorModeChange={settings.setMatureMode}
              onCraftChange={(craft) => void playSession.persistCraft(craft)}
              onSaveAndExit={() => void playSession.saveAndExit()}
              saveBusy={playSession.isExiting}
              saveFailed={playSession.exitFailed}
            />
          ),
        }}
      />
    </>
  )
}
