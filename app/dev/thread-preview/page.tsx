import { notFound } from "next/navigation"
import { WaitingRoom } from "@/components/waiting-room"
import { BagFixture } from "./bag"
import { GameRoom } from "@/components/game-room"
import { GameSettingsProvider } from "@/contexts/game-settings"
import { devThreadFixturePlayer, devThreadFixtureSession } from "@/lib/game/dev-thread-fixture"

/** Local preview of the playing screen. Production builds 404. */
export default async function DevThreadPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ panel?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const player = devThreadFixturePlayer()
  const { panel } = await searchParams
  if (panel === "potions") return <BagFixture potions />
  if (panel === "bag") return <BagFixture />
  if (panel === "party")
    return (
      <WaitingRoom
        session={{
          ...devThreadFixtureSession(),
          status: "waiting",
          max_players: 4,
          owner_user_id: "host",
        }}
        currentPlayer={player}
        allPlayers={[player, { ...player, id: "host-seat", user_id: "host", character_name: null }]}
      />
    )
  return (
    <GameSettingsProvider>
      <GameRoom session={devThreadFixtureSession()} currentPlayer={player} allPlayers={[player]} />
    </GameSettingsProvider>
  )
}
