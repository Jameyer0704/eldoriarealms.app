"use client"

import type { StoryMemory } from "@/lib/game/story-memory"
import { buildCompanionCodex } from "@/lib/game/companion-codex"
import { Button } from "@/components/ui/button"
import { Progress } from "@/components/ui/progress"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Users } from "lucide-react"
import { WorldCompanion } from "./world-props"
import { ReplyControls } from "./command-form"

export function CompanionCodex({
  memory,
  onSpeak,
}: {
  memory: StoryMemory | null
  onSpeak: (prompt: string) => void
}) {
  const entries = buildCompanionCodex(memory)

  return (
    <Card className="min-w-0 max-w-full overflow-x-hidden bg-card/80 border-border">
      <CardHeader className="py-2 px-3">
        <CardTitle className="text-sm flex items-center gap-2">
          <Users className="size-4 text-primary" />
          Companions
        </CardTitle>
      </CardHeader>
      <CardContent className="px-3 pb-3 space-y-3">
        {entries.length === 0 ? (
          <p className="text-xs text-muted-foreground">
            Companions you meet will be remembered here.
          </p>
        ) : (
          <ReplyControls label="Companion command">
            {entries.map((entry, index) => (
              <div
                key={`${entry.id}:${index}`}
                className="min-w-0 rounded-md border border-border/60 px-2.5 py-2 space-y-2"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <WorldCompanion name={entry.name} size={42} />
                    <p className="text-sm font-medium break-words">{entry.name}</p>
                  </div>
                  <span className="text-xs text-muted-foreground shrink-0">{entry.bondLabel}</span>
                </div>
                <p className="text-sm text-muted-foreground break-words">{entry.role}</p>
                {entry.moments.length > 0 ? (
                  <ul className="text-xs text-muted-foreground space-y-1 break-words">
                    {entry.moments.map((moment) => (
                      <li key={moment}>{moment}</li>
                    ))}
                  </ul>
                ) : null}
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs text-muted-foreground w-14 shrink-0">Affection</span>
                    <Progress
                      aria-label={`Affection with ${entry.name}`}
                      value={entry.affectionPercent}
                      className="h-1.5 flex-1"
                    />
                  </div>
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="text-xs text-muted-foreground w-14 shrink-0">Trust</span>
                    <Progress
                      aria-label={`Trust with ${entry.name}`}
                      value={entry.trustPercent}
                      className="h-1 flex-1"
                    />
                  </div>
                </div>
                <Button
                  type="button"
                  data-reply=""
                  className="min-h-[44px] h-auto w-full min-w-0 whitespace-normal text-center text-base"
                  onClick={() => onSpeak(entry.speakPrompt)}
                >
                  {`Speak with ${entry.name}`}
                </Button>
              </div>
            ))}
          </ReplyControls>
        )}
      </CardContent>
    </Card>
  )
}
