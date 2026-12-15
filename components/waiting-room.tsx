"use client"

import { useState, useEffect, useRef, useTransition } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import type { GameSession, Player } from "@/lib/types"
import { startGame } from "@/app/actions/game-actions"
import { RefreshCw, Users, PlayCircle } from "lucide-react"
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

  const [failed, setFailed] = useState(false)
  const [copyFailed, setCopyFailed] = useState(false)
  const [refreshing, refresh] = useTransition()
  const [origin, setOrigin] = useState("")
  const invite = useRef<HTMLInputElement>(null)
  const inviteUrl = `${origin}/join/${session.id}`
  const ready = allPlayers.filter((player) => player.character_name?.trim()).length

  useEffect(() => {
    setOrigin(window.location.origin)
  }, [])

  const copyInvite = async () => {
    setCopyFailed(false)
    try {
      await navigator.clipboard.writeText(inviteUrl)
      setCopied(true)
      toast.success("Invite link copied.")
      window.setTimeout(() => setCopied(false), 2000)
    } catch {
      setCopied(false)
      setCopyFailed(true)
      invite.current?.focus()
      invite.current?.select()
    }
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
    if (isStarting) return
    setFailed(false)
    setIsStarting(true)
    try {
      await startGame(session.id)
      refresh(() => router.refresh())
    } catch {
      setFailed(true)
    } finally {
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
              {ready} ready · {allPlayers.length}/{maxPlayers} seats taken
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-display text-xl text-primary">Your party</h2>
                <Button
                  type="button"
                  className="min-h-11"
                  variant="outline"
                  disabled={refreshing || isStarting}
                  onClick={() => refresh(() => router.refresh())}
                >
                  <RefreshCw aria-hidden className="size-4" />{" "}
                  {refreshing ? "Checking…" : "Refresh party"}
                </Button>
              </div>
              <p className="text-sm text-muted-foreground" role="status">
                {isOwner
                  ? "Refresh to check who has finished their hero before you start."
                  : "When your host starts the game, refresh the party to enter."}
              </p>
              <div className="space-y-2">
                {allPlayers.map((player) => (
                  <div
                    key={player.id}
                    className="flex items-center gap-3 p-3 rounded-lg bg-muted/50 min-w-0"
                  >
                    <Badge variant="outline">
                      {player.user_id === session.owner_user_id
                        ? "Host"
                        : player.character_name
                          ? "Ready"
                          : "Joining"}
                    </Badge>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {player.character_name || "Creating a hero"}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {[player.character_class, player.character_race]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </div>
                    {player.id === currentPlayer.id && (
                      <Badge className="bg-primary/20 text-primary shrink-0">You</Badge>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {allPlayers.length < maxPlayers && (
              <div className="space-y-2">
                <label className="text-sm font-medium" htmlFor="party-link">
                  Invite friends
                </label>
                <input
                  id="party-link"
                  ref={invite}
                  readOnly
                  value={inviteUrl}
                  className="min-h-11 w-full rounded-lg border border-border bg-muted/30 px-3 text-base"
                  onFocus={(event) => event.currentTarget.select()}
                />
                {copyFailed && (
                  <p role="alert">Copy the selected link using your device’s copy command.</p>
                )}
                <div className="flex flex-wrap gap-2">
                  <Button
                    type="button"
                    disabled={!origin}
                    className="flex-1 min-h-11"
                    onClick={() => void shareInvite()}
                  >
                    Share invite
                  </Button>
                  <Button
                    type="button"
                    disabled={!origin}
                    variant="outline"
                    className="flex-1 min-h-11"
                    onClick={() => void copyInvite()}
                  >
                    {copied ? "Copied" : "Copy link"}
                  </Button>
                </div>
              </div>
            )}
            {failed && (
              <p role="alert">
                Couldn’t confirm the start. Refresh the party to check before trying again.
              </p>
            )}

            <div className="space-y-2 pt-4 border-t">
              {isOwner && (
                <Button
                  onClick={() => void handleStartGame()}
                  disabled={isStarting || refreshing || allPlayers.length === 0}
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
      </div>
    </div>
  )
}
