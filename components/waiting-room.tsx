"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { GameSession, Player } from "@/lib/types"
import { startGame } from "@/app/actions/game-actions"
import { Users, PlayCircle } from "lucide-react"
import { toast } from "sonner"

interface WaitingRoomProps {
  session: GameSession
  currentPlayer: Player
  allPlayers: Player[]
}

export function WaitingRoom({ session, currentPlayer, allPlayers }: WaitingRoomProps) {
  const router = useRouter()
  const [isStarting, setIsStarting] = useState(false)
  const [copied, setCopied] = useState(false)

  const inviteUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/join/${session.id}`

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    toast.success("Invite link copied.")
    window.setTimeout(() => setCopied(false), 2000)
  }

  const shareInvite = async () => {
    const payload = { title: session.name, text: "Join my Eldoria adventure.", url: inviteUrl }
    if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
      try {
        await navigator.share(payload)
        return
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return
      }
    }
    await copyInvite()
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
  const maxPlayers = session.max_players ?? 4

  return (
    <div className="min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4 py-6">
      <div className="w-full max-w-lg min-w-0 space-y-4">
        <Card className="border-primary/20 min-w-0 overflow-x-hidden">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 min-w-0">
              <Users className="size-5 shrink-0" />
              <span className="truncate">{session.name}</span>
            </CardTitle>
            <CardDescription>
              Waiting for players · {allPlayers.length}/{maxPlayers} joined
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <p className="text-sm font-medium">Party ({allPlayers.length}/{maxPlayers})</p>
              <div className="space-y-2">
                {allPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 min-w-0"
                  >
                    <Badge variant="outline">{player.level}</Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">{player.character_name}</p>
                      <p className="text-xs text-muted-foreground truncate">
                        {player.character_class} · {player.character_race}
                      </p>
                    </div>
                    {player.id === currentPlayer.id && (
                      <Badge className="bg-primary/20 text-primary shrink-0">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">Invite friends</p>
              <p className="text-sm break-all text-muted-foreground">{inviteUrl}</p>
              <Button type="button" className="w-full min-h-11" onClick={() => void shareInvite()}>
                Share invite
              </Button>
              <Button type="button" variant="outline" className="w-full min-h-11" onClick={() => void copyInvite()}>
                {copied ? "Copied" : "Copy link"}
              </Button>
            </div>

            <div className="space-y-2 pt-4 border-t">
              {isOwner && (
                <Button
                  onClick={() => void handleStartGame()}
                  disabled={isStarting || allPlayers.length === 0}
                  className="w-full min-h-11"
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
                className="w-full min-h-11"
              >
                Back to Lobby
              </Button>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-muted/30 border-border min-w-0 overflow-x-hidden">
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