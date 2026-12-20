import { notFound } from "next/navigation"
import { WaitingRoom } from "@/components/waiting-room"
import { BagFixture } from "./bag"
import { GameRoom } from "@/components/game-room"
import { GameSettingsProvider } from "@/contexts/game-settings"
import { devThreadFixturePlayer, devThreadFixtureSession } from "@/lib/game/dev-thread-fixture"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"

/** Local preview of the playing screen. Production builds 404. */
export default async function DevThreadPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string; guest?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const player = devThreadFixturePlayer()
  const { panel, guest } = await searchParams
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
