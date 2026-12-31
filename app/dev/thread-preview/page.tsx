import { notFound } from "next/navigation"
import { WaitingRoom } from "@/components/waiting-room"
import { BagFixture } from "./bag"
import { GameLobby } from "@/components/game-lobby"
import { chronicleForInstant } from "@/lib/game/daily-chronicle"
import { toCampaignCard } from "@/lib/game/campaign-library"
import { GameRoom } from "@/components/game-room"
import { GameSettingsProvider } from "@/contexts/game-settings"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { devThreadFixturePlayer, devThreadFixtureSession } from "@/lib/game/dev-thread-fixture"

/** Local preview of the playing screen. Production builds 404. */
export default async function DevThreadPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string; guest?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const player = devThreadFixturePlayer()
  const { panel, guest } = await searchParams
  if (panel === "lobby") {
    const session = devThreadFixtureSession()
    const adventure = toCampaignCard({
      sessionId: session.id,
      name: session.name,
      status: "playing",
      ownerUserId: "fixture-user",
      viewerUserId: "fixture-user",
      memory: session.story_memory,
      characterName: "Mira",
      location: "Lantern Quay",
      portraitUrl: null,
      portraitAssetKey: null,
      scenarioLabel: null,
      turnCount: 0,
      lastPlayedAt: null,
      nowMs: 0,
    })
    return (
      <GameSettingsProvider>
        <GameLobby
          signedIn
          legalStatus="unavailable"
          initialCampaigns={[adventure]}
          recap={null}
          chronicle={chronicleForInstant(new Date("2026-12-01"))}
          pricingTeaserPlans={[]}
        />
      </GameSettingsProvider>
    )
  }
  if (panel === "explore") {
    const session = devThreadFixtureSession()
    const dock = { ...player, location: "Harbor Docks" }
    session.story_memory = {
      ...session.story_memory,
      tideglass: { version: 1, moves: [] },
      scene: { where: dock.location, present: [], timeOfDay: "dusk", tension: 0, beat: "quiet" },
      clock: { day: 1, time: "dusk" },
    }
    return (
      <GameSettingsProvider>
        <GameRoom session={session} currentPlayer={dock} allPlayers={[dock]}
          isGuest={guest === "1"}
          exploreScenesByLocationId={serializeExploreScenesPack()} />
      </GameSettingsProvider>
    )
  }
  if (panel === "potions") return <BagFixture potions />
  if (panel === "bag") return <BagFixture />
  const session = devThreadFixtureSession()
  if (panel === "party")
    return (
      <WaitingRoom
        session={{
          ...session,
          status: "waiting",
          max_players: 4,
          owner_user_id: "host",
        }}
        currentPlayer={player}
        allPlayers={[player, { ...player, id: "host-seat", user_id: "host", character_name: null }]}
      />
    )
  if (panel === "explore") {
    player.location = "Harbor Docks"
    if (session.story_memory) {
      session.story_memory.scene = {
        where: player.location,
        present: [],
        timeOfDay: "dusk",
        tension: 2,
        beat: "quiet",
      }
    }
  }
  return (
    <GameSettingsProvider>
      <GameRoom
        session={session}
        currentPlayer={player}
        allPlayers={[player]}
        isGuest={guest === "1"}
        exploreScenesByLocationId={panel === "explore" ? serializeExploreScenesPack() : undefined}
      />
    </GameSettingsProvider>
  )
}
