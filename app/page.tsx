import { getGameSessions } from "./actions/game-actions"
import { GameLobby } from "@/components/game-lobby"

export default async function Home() {
  const sessions = await getGameSessions()

  return <GameLobby initialSessions={sessions} />
}
