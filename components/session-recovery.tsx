"use client"

import { useEffect, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { getStoredSession, storeSession } from "@/lib/storage"
import { Loader2, RefreshCw } from "lucide-react"
import { Button } from "@/components/ui/button"

interface SessionRecoveryProps {
  sessionId: string
  children: React.ReactNode
}

export function SessionRecovery({ sessionId, children }: SessionRecoveryProps) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [status, setStatus] = useState<"checking" | "recovering" | "ready" | "failed">("checking")
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const urlToken = searchParams.get("token")

    if (urlToken) {
      // Token in URL - we're good, just mark as ready
      setStatus("ready")
      return
    }

    // No token in URL - try to recover from storage
    const stored = getStoredSession(sessionId)

    if (stored?.playerToken) {
      setStatus("recovering")
      // Redirect with the stored token
      router.replace(`/game/${sessionId}?token=${stored.playerToken}`)
    } else {
      // No stored session - cannot recover
      setStatus("failed")
      setError("Your session has expired. Please rejoin the game from the lobby.")
    }
  }, [sessionId, searchParams, router])

  if (status === "checking" || status === "recovering") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-950 text-stone-100">
        <div className="flex flex-col items-center gap-4 rounded-lg border border-stone-800 bg-stone-900/50 p-8">
          <Loader2 className="h-8 w-8 animate-spin text-amber-500" />
          <div className="text-center">
            <h2 className="text-xl font-semibold">
              {status === "recovering" ? "Resuming Your Adventure..." : "Loading..."}
            </h2>
            <p className="mt-1 text-sm text-stone-400">
              {status === "recovering" 
                ? "Reconnecting to your game session" 
                : "Checking session status"}
            </p>
          </div>
        </div>
      </div>
    )
  }

  if (status === "failed") {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-stone-950 text-stone-100">
        <div className="flex max-w-md flex-col items-center gap-4 rounded-lg border border-red-900/50 bg-stone-900/50 p-8 text-center">
          <div className="rounded-full bg-red-900/20 p-3">
            <RefreshCw className="h-6 w-6 text-red-400" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-red-400">Session Expired</h2>
            <p className="mt-2 text-sm text-stone-400">{error}</p>
          </div>
          <Button 
            onClick={() => router.push("/")}
            className="mt-2 bg-amber-600 hover:bg-amber-700"
          >
            Return to Lobby
          </Button>
        </div>
      </div>
    )
  }

  return <>{children}</>
}

/**
 * Hook to store session data after successful authentication
 */
export function useSessionStorage(
  sessionId: string,
  playerId: string,
  playerToken: string,
  characterName?: string
) {
  useEffect(() => {
    if (sessionId && playerId && playerToken) {
      storeSession({
        sessionId,
        playerId,
        playerToken,
        characterName,
      })
    }
  }, [sessionId, playerId, playerToken, characterName])
}
