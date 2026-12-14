import { notFound } from "next/navigation"
import { GameRoom } from "@/components/game-room"
import { GameSettingsProvider } from "@/contexts/game-settings"
import {
  devThreadFixturePlayer,
  devThreadFixtureSession,
} from "@/lib/game/dev-thread-fixture"

/** Local preview of the playing screen. Production builds 404. */
export default function DevThreadPreviewPage() {
  if (process.env.NODE_ENV === "production") notFound()
  const player = devThreadFixturePlayer()
  return (
    <GameSettingsProvider>
      <GameRoom session={devThreadFixtureSession()} currentPlayer={player} allPlayers={[player]} />
    </GameSettingsProvider>
  )
}
