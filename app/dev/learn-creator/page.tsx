import { notFound } from "next/navigation"
import { GameRoom } from "@/components/game-room"
import { GameSettingsProvider } from "@/contexts/game-settings"
import { devThreadFixturePlayer, devThreadFixtureSession } from "@/lib/game/dev-thread-fixture"

/** Local preview of creator help labels. Production builds 404. */
export default function DevLearnCreatorPage() {
  if (process.env.NODE_ENV === "production") notFound()
  const player = { ...devThreadFixturePlayer(), character_name: null }
  const session = devThreadFixtureSession()
  return (
    <GameSettingsProvider>
      <GameRoom session={session} currentPlayer={player} allPlayers={[player]} />
    </GameSettingsProvider>
  )
}
