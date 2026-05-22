import { GameSettingsProvider } from "@/contexts/game-settings"
import type { ReactNode } from "react"

export default function GameLayout({ children }: { children: ReactNode }) {
  return <GameSettingsProvider>{children}</GameSettingsProvider>
}
