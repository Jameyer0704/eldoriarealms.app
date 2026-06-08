"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { joinGameSessionEmpty } from "@/app/actions/game-actions"
import { Users, Swords } from "lucide-react"
import type { GameSession } from "@/lib/types"

interface JoinGameClientProps {
  session: GameSession
}

export function JoinGameClient({ session }: JoinGameClientProps) {
  const router = useRouter()
  const [playerName, setPlayerName] = useState(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("eldoria_player_name") ?? ""
    }
    return ""
  })
  const [isJoining, setIsJoining] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const handleJoin = async () => {
    if (!playerName.trim()) return
    setIsJoining(true)
    setError(null)
    // Persist the name so character creator can prefill it
    localStorage.setItem("eldoria_player_name", playerName.trim())

    try {
      // Creates an empty player row; the game page will show CharacterCreator
      await joinGameSessionEmpty(session.id)
      router.push(`/game/${session.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to join game")
      setIsJoining(false)
    }
  }

  return (
    <div className="min-h-dvh bg-background flex items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader className="text-center pb-4">
          <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <Users className="size-6 text-primary" />
          </div>
          <CardTitle className="text-lg">Join Game</CardTitle>
          <CardDescription className="text-sm">
            You&apos;ve been invited to join <span className="font-medium text-foreground">{session.name}</span>
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <label className="text-sm font-medium">Your Name</label>
            <Input
              placeholder="Enter your adventurer name..."
              value={playerName}
              onChange={(e) => setPlayerName(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && playerName.trim() && handleJoin()}
              disabled={isJoining}
              className="h-11"
              autoFocus
            />
          </div>
          
          {error && (
            <p className="text-sm text-destructive">{error}</p>
          )}
          
          <Button 
            className="w-full h-11" 
            onClick={handleJoin} 
            disabled={isJoining || !playerName.trim()}
          >
            {isJoining ? (
              "Joining..."
            ) : (
              <><Swords className="size-4 mr-2" />Join Adventure</>
            )}
          </Button>
          
          <p className="text-xs text-center text-muted-foreground">
            You&apos;ll create your character after joining
          </p>
        </CardContent>
      </Card>
    </div>
  )
}
