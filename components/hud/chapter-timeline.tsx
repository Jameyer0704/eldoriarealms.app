"use client"

import type { ChapterTimeline as ChapterTimelineModel } from "@/lib/game/chapter-timeline"

export function ChapterTimeline({
  timeline,
  onJumpToMessage,
}: {
  timeline: ChapterTimelineModel
  onJumpToMessage?: (messageId: string) => void
}) {
  if (timeline.chapters.length === 0) {
    return <p className="text-xs text-muted-foreground">Chapters appear as you play.</p>
  }
  return (
    <div className="min-w-0 max-w-full space-y-3 overflow-x-hidden">
      {timeline.chapters.map((chapter) => (
        <section key={chapter.number} className="min-w-0 max-w-full">
          <h3 className="text-sm font-medium break-words">{chapter.title}</h3>
          {chapter.reactions.length > 0 ? (
            <div className="mt-1 flex min-w-0 max-w-full flex-wrap gap-2 overflow-x-hidden">
              {chapter.reactions.map((badge) => (
                <button
                  key={badge.messageId}
                  type="button"
                  className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-full border border-primary/25 bg-primary/10 px-3 text-base text-primary"
                  onClick={() => onJumpToMessage?.(badge.messageId)}
                >
                  {badge.label}
                </button>
              ))}
            </div>
          ) : null}
          <ul className="mt-1 max-h-72 space-y-1 overflow-y-auto overflow-x-hidden overscroll-contain">
            {chapter.milestones.map((milestone) => {
              const canJump = Boolean(milestone.messageId && onJumpToMessage)
              if (!canJump || !milestone.messageId) {
                return (
                  <li key={milestone.id} className="min-w-0 rounded-md px-2 py-2">
                    <p className="text-sm break-words">{milestone.label}</p>
                    <p className="text-xs text-muted-foreground break-words">{milestone.detail}</p>
                  </li>
                )
              }
              const messageId = milestone.messageId
              return (
                <li key={milestone.id} className="min-w-0">
                  <button
                    type="button"
                    className="flex min-h-[44px] w-full min-w-0 items-center rounded-md px-2 text-left text-base break-words"
                    onClick={() => onJumpToMessage?.(messageId)}
                  >
                    <span className="min-w-0">
                      <span className="block break-words">{milestone.label}</span>
                      <span className="block text-xs text-muted-foreground break-words">{milestone.detail}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        </section>
      ))}
    </div>
  )
}