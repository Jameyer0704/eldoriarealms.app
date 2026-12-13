"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { joinGameSessionEmpty } from "@/app/actions/game-actions"
import { contentModeErrorMessage } from "@/lib/ai/content-mode"
import { JOIN_AGE_GATE_MESSAGE, JOIN_KICKED_MESSAGE } from "@/lib/game/party-gate"
import { Users, Swords } from "lucide-react"

export interface JoinPreview {
  sessionId: string
  name: string
  gate: "open" | "age" | "kicked" | "full" | "missing"
}

const joinButtonClass = "w-full min-h-[44px] h-auto text-base whitespace-normal"

export function JoinGameClient({ preview }: { preview: JoinPreview }) {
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
    localStorage.setItem("eldoria_player_name", playerName.trim())

    try {
      await joinGameSessionEmpty(preview.sessionId)
      router.push(`/game/${preview.sessionId}`)
    } catch (err) {
      const message = err instanceof Error ? err.message : ""
      if (message === "PARTY_AGE_REQUIRED") {
        setError(JOIN_AGE_GATE_MESSAGE)
      } else if (message === "PARTY_KICKED") {
        setError(JOIN_KICKED_MESSAGE)
      } else {
        setError(contentModeErrorMessage(message) ?? (message || "Failed to join game"))
      }
      setIsJoining(false)
    }
  }

  return (
    <div className="min-h-dvh overflow-x-hidden safe-area-body bg-background flex items-center justify-center px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))]">
      <Card className="w-full max-w-sm min-w-0">
        <CardHeader className="text-center pb-4">
          <div className="size-12 rounded-full bg-primary/10 flex items-center justify-center mx-auto mb-3">
            <Users className="size-6 text-primary" />
          </div>
          {preview.gate === "age" ? (
            <>
              <CardTitle className="text-lg">Check your age</CardTitle>
              <CardDescription className="text-sm text-left">{JOIN_AGE_GATE_MESSAGE}</CardDescription>
            </>
          ) : preview.gate === "kicked" ? (
            <>
              <CardTitle className="text-lg">Seat closed</CardTitle>
              <CardDescription className="text-sm text-left">{JOIN_KICKED_MESSAGE}</CardDescription>
            </>
          ) : (
            <>
              <CardTitle className="text-lg">Join adventure</CardTitle>
              <CardDescription className="text-sm">
                You&apos;ve been invited to{" "}
                <span className="font-medium text-foreground">{preview.name}</span>
              </CardDescription>
              <p className="text-sm text-center text-muted-foreground break-words">
                Host covers turns — free to join
              </p>
            </>
          )}
        </CardHeader>
        <CardContent className="space-y-4">
          {preview.gate === "age" ? (
            <div className="space-y-2">
              <Button asChild className={joinButtonClass}>
                <Link href="/login">Sign in</Link>
              </Button>
              <Button asChild variant="outline" className={joinButtonClass}>
                <Link href="/account">Account</Link>
              </Button>
            </div>
          ) : preview.gate === "kicked" ? (
            <Button asChild variant="outline" className={joinButtonClass}>
              <Link href="/">Return to lobby</Link>
            </Button>
          ) : (
            <>
              <div className="space-y-2">
                <label className="text-sm font-medium">Your name</label>
                <input
                  type="text"
                  value={playerName}
                  onChange={(e) => setPlayerName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && playerName.trim() && !isJoining) void handleJoin()
                  }}
                  disabled={isJoining}
                  placeholder="Enter your adventurer name..."
                  autoComplete="nickname"
                  enterKeyHint="done"
                  aria-label="Your name"
                  autoFocus
                  className="min-h-[44px] w-full min-w-0 rounded-md border border-input bg-transparent px-3 text-base"
                />
              </div>

              {error && <p className="text-sm text-destructive">{error}</p>}

              <Button
                className={joinButtonClass}
                onClick={() => void handleJoin()}
                disabled={isJoining || !playerName.trim()}
              >
                {isJoining ? (
                  "Joining..."
                ) : (
                  <>
                    <Swords className="size-4 mr-2" />
                    Join adventure
                  </>
                )}
              </Button>

              <p className="text-xs text-center text-muted-foreground">
                You&apos;ll create your character after joining
              </p>
            </>
          )}
        </CardContent>
      </Card>
    </div>
  )
}