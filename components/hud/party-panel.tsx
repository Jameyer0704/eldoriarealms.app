"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import type { Player } from "@/lib/types"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Users, Heart } from "lucide-react"
import { cn } from "@/lib/utils"
import { kickPlayer, setPlayerMuted, reportTable } from "@/app/actions/party-actions"
import { isPlayerMuted, type ReportReason } from "@/lib/game/party-gate"
import { toast } from "sonner"

export interface PartyPanelProps {
  players: Player[]
  currentPlayerId: string
  currentTurnPlayerId?: string | null
  isHost?: boolean
  sessionId: string
  className?: string
}

export function PartyPanel({
  players,
  currentPlayerId,
  currentTurnPlayerId,
  isHost = false,
  sessionId,
  className,
}: PartyPanelProps) {
  const router = useRouter()
  const [copied, setCopied] = useState(false)
  const [pendingKickId, setPendingKickId] = useState<string | null>(null)
  const [reportPlayerId, setReportPlayerId] = useState<string | null>(null)
  const [reportNote, setReportNote] = useState("")
  const [reportReason, setReportReason] = useState<ReportReason>("harassment")

  const inviteUrl = useMemo(
  () => `${typeof window !== "undefined" ? window.location.origin : ""}/join/${sessionId}`,
    [sessionId],
  )

  const copyInvite = async () => {
    await navigator.clipboard.writeText(inviteUrl)
    setCopied(true)
    toast.success("Invite link copied.")
    window.setTimeout(() => setCopied(false), 2000)
  }

  const shareInvite = async () => {
    const payload = { title: "Eldoria", text: "Join my Eldoria adventure.", url: inviteUrl }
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

  const handleKick = async (playerId: string) => {
    if (pendingKickId !== playerId) {
      setPendingKickId(playerId)
      return
    }
    const result = await kickPlayer(sessionId, playerId)
    setPendingKickId(null)
    if (result.ok) {
      toast.success("Removed from the party.")
      router.refresh()
    } else {
      toast.error("Couldn't update the party.")
    }
  }

  const handleMute = async (player: Player) => {
    const muted = isPlayerMuted(player.conditions)
    const result = await setPlayerMuted(sessionId, player.id, !muted)
    if (result.ok) {
      router.refresh()
    } else {
      toast.error("Couldn't update the party.")
    }
  }

  const sendReport = async (target: "room" | "player", targetPlayerId: string | null) => {
    const result = await reportTable(sessionId, {
      target,
      targetPlayerId,
      reason: reportReason,
      note: reportNote,
    })
    if (result.ok) {
      toast.success("Report sent. A moderator can review it.")
      setReportNote("")
      setReportPlayerId(null)
    } else {
      toast.error("Couldn't send the report.")
    }
  }

  return (
    <Card className={cn("bg-card border-border min-w-0 overflow-x-hidden", className)}>
      <CardHeader className="pb-2 pt-3 px-3 space-y-2">
        <CardTitle className="text-sm text-foreground flex items-center gap-2 min-w-0">
          <Users className="w-4 h-4 text-chart-3 shrink-0" />
          Party
          <Badge variant="secondary" className="text-[10px] ml-auto shrink-0">
            {players.length}
          </Badge>
        </CardTitle>
        {sessionId ? (
          <Button type="button" className="w-full min-h-11" onClick={() => void shareInvite()}>
            {copied ? "Copied" : "Share invite"}
          </Button>
        ) : null}
      </CardHeader>

      <CardContent className="px-3 pb-3">
        <div className="max-h-48 overflow-y-auto overflow-x-hidden space-y-2">
          {players.map((player) => {
            const maxHp = player.max_hit_points || 1
            const hpPercentage = (player.hit_points / maxHp) * 100
            const isCurrentPlayer = player.id === currentPlayerId
            const muted = isPlayerMuted(player.conditions)
            const showHostActions = isHost && player.id !== currentPlayerId

            return (
              <div
                key={player.id}
                className={cn(
                  "p-2 rounded-md transition-colors min-w-0",
                  "bg-muted/30",
                  isCurrentPlayer && "border border-primary/30 bg-primary/5",
                )}
              >
                <div className="flex items-center justify-between mb-1.5 gap-2 min-w-0">
                  <div className="flex items-center gap-1.5 min-w-0 flex-1">
                    <span className="text-xs font-medium text-foreground truncate">
                      {player.character_name}
                    </span>
                    {player.id === currentTurnPlayerId ? (
                      <span className="rounded-full px-2 py-0.5 text-[11px] bg-primary/15 text-primary shrink-0">
                        Turn
                      </span>
                    ) : null}
                    {muted ? (
                      <span className="rounded-full px-2 py-0.5 text-[11px] bg-muted text-muted-foreground shrink-0">
                        Muted
                      </span>
                    ) : null}
                  </div>
                  <Badge variant="outline" className="text-[10px] shrink-0">
                    L{player.level}
                  </Badge>
                </div>

                <div className="text-[10px] text-muted-foreground mb-1.5 truncate">
                  {player.character_race} {player.character_class}
                </div>

                <div className="flex items-center gap-2">
                  <Heart
                    className={cn(
                      "w-3 h-3 shrink-0",
                      hpPercentage < 25
                        ? "text-destructive"
                        : hpPercentage < 50
                          ? "text-primary"
                          : "text-accent",
                    )}
                  />
                  <div className="flex-1 h-1.5 bg-muted rounded-full overflow-hidden">
                    <div
                      className={cn(
                        "h-full transition-all duration-300 rounded-full",
                        hpPercentage < 25
                          ? "bg-destructive"
                          : hpPercentage < 50
                            ? "bg-primary"
                            : "bg-accent",
                      )}
                      style={{ width: `${Math.min(100, hpPercentage)}%` }}
                    />
                  </div>
                  <span className="text-[10px] text-muted-foreground min-w-[40px] text-right shrink-0">
                    {player.hit_points}/{maxHp}
                  </span>
                </div>

                {showHostActions ? (
                  <div className="flex flex-wrap gap-2 mt-2">
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => void handleKick(player.id)}
                    >
                      {pendingKickId === player.id ? "Confirm kick" : "Kick"}
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="min-h-11"
                      onClick={() => void handleMute(player)}
                    >
                      {muted ? "Unmute" : "Mute"}
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="min-h-11"
                      onClick={() => setReportPlayerId(reportPlayerId === player.id ? null : player.id)}
                    >
                      Report
                    </Button>
                  </div>
                ) : (
                  !isHost &&
                  player.id === currentPlayerId && (
                    <details className="mt-2">
                      <summary className="min-h-11 flex items-center text-xs cursor-pointer list-none">
                        Report table
                      </summary>
                      <div className="pt-2 space-y-2">
                        <ReportForm
                          reason={reportReason}
                          setReason={setReportReason}
                          note={reportNote}
                          setNote={setReportNote}
                          onSend={() => void sendReport("room", null)}
                        />
                      </div>
                    </details>
                  )
                )}

                {reportPlayerId === player.id ? (
                  <div className="mt-2 border-t border-border/60 pt-2">
                    <ReportForm
                      reason={reportReason}
                      setReason={setReportReason}
                      note={reportNote}
                      setNote={setReportNote}
                      onSend={() => void sendReport("player", player.id)}
                    />
                  </div>
                ) : null}
              </div>
            )
          })}
        </div>
      </CardContent>
    </Card>
  )
}

function ReportForm({
  reason,
  setReason,
  note,
  setNote,
  onSend,
}: {
  reason: ReportReason
  setReason: (r: ReportReason) => void
  note: string
  setNote: (n: string) => void
  onSend: () => void
}) {
  const reasons: ReportReason[] = ["harassment", "spam", "unsafe", "other"]
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {reasons.map((r) => (
          <Button
            key={r}
            type="button"
            size="sm"
            variant={reason === r ? "default" : "outline"}
            className="min-h-11 capitalize"
            onClick={() => setReason(r)}
          >
            {r}
          </Button>
        ))}
      </div>
      <Input
        className="text-base"
        maxLength={280}
        value={note}
        onChange={(e) => setNote(e.target.value)}
        placeholder="Note (optional)"
        aria-label="Note"
      />
      <Button type="button" className="w-full min-h-11" onClick={onSend}>
        Send report
      </Button>
    </div>
  )
}