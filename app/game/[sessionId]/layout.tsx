import { GameSettingsProvider } from "@/contexts/game-settings"
import type { ReactNode } from "react"

export default function GameLayout({ children }: { children: ReactNode }) {
  return (
    <GameSettingsProvider>
      <div className="min-h-[100dvh] max-w-[100vw] overflow-x-hidden">{children}</div>
    </GameSettingsProvider>
  )
}