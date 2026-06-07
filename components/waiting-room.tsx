"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { GameSession, Player } from "@/lib/types"
import { startGame } from "@/app/actions/game-actions"
import { Users, PlayCircle, Copy, Check } from "lucide-react"
import { toast } from "sonner"

interface WaitingRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function WaitingRoom({
  session,
  currentPlayer,
  allPlayers,
}: WaitingRoomProps) {
  const router = useRouter()
  const [isStarting, setIsStarting] = useState(false)
  const [copied, setCopied] = useState(false)

  const inviteUrl = `${typeof window !== 'undefined' ? window.location.origin : ''}/join/${session.id}`

  const handleCopyInvite = () => {
    navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    setTimeout(() => setCopied(false), 2000)
  }

  const handleStartGame = async () => {
    setIsStarting(true)
    try {
      await startGame(session.id)
      router.refresh()
    } catch (error) {
      console.error("Failed to start game:", error)
      toast.error(error instanceof Error ? error.message : "Failed to start game — please try again")
      setIsStarting(false)
    }
  }

  const isOwner = session.owner_user_id === currentPlayer.user_id

  return (
    <div className="min-h-dvh bg-background flex items-center justify-center p-4">
      <div className="w-full max-w-lg space-y-4">
        {/* Session Info */}
        <Card className="border-primary/20">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Users className="size-5" />
              {session.name}
            </CardTitle>
            <CardDescription>Waiting for players · {allPlayers.length}/{session.max_players} joined</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Players List */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Party Members ({allPlayers.length}/4)</p>
              <div className="space-y-2">
                {allPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50"
                  >
                    <Badge variant="outline">{player.level}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{player.character_name}</p>
                      <p className="text-xs text-muted-foreground">
                        {player.character_class} · {player.character_race}
                      </p>
                    </div>
                    {player.id === currentPlayer.id && (
                      <Badge className="bg-primary/20 text-primary">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Invite Link */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Invite Link</p>
              <div className="flex gap-2">
                <div className="flex-1 p-2 rounded-lg bg-muted text-xs font-mono text-muted-foreground truncate">
                  {inviteUrl}
                </div>
                <Button
                  size="icon"
                  variant="outline"
                  onClick={handleCopyInvite}
                  className="shrink-0"
                  aria-label="Copy invite link"
                >
                  {copied ? (
                    <Check className="size-4 text-green-500" />
                  ) : (
                    <Copy className="size-4" />
                  )}
                </Button>
              </div>
            </div>

            {/* Actions */}
            <div className="space-y-2 pt-4 border-t">
              {isOwner && (
                <Button
                  onClick={handleStartGame}
                  disabled={isStarting || allPlayers.length === 0}
                  className="w-full"
                  size="lg"
                >
                  {isStarting ? (
                    <>
                      <span className="animate-spin mr-2">⏳</span>
                      Starting...
                    </>
                  ) : (
                    <>
                      <PlayCircle className="size-4 mr-2" />
                      Start Game
                    </>
                  )}
                </Button>
              )}
              <Button
                variant="outline"
                onClick={() => router.push("/")}
                className="w-full"
              >
                Back to Lobby
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Instructions */}
        <Card className="bg-muted/30 border-border">
          <CardContent className="pt-4">
            <p className="text-xs text-muted-foreground">
              {isOwner
                ? "Share the invite link with your friends and click Start Game when everyone is ready!"
                : "Waiting for the party leader to start the game..."}
            </p>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
