"use client"

import { placeLabel } from "@/lib/game/place-label"
import { useMemo, useRef, useState } from "react"
import type { TideSave } from "@/lib/game/tideglass"
import { courtRecap } from "@/lib/game/court-recap"
import { useCourtProgress } from "@/components/game/court-progress"
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { buildStorybook, type StorybookMessage } from "@/lib/game/storybook-reader"

export function StorybookReaderModal({
  open,
  onOpenChange,
  title,
  messages,
  voyage,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  messages: readonly StorybookMessage[]
  voyage?: TideSave
}) {
  const [face, setFace] = useState<"serif" | "sans">("serif")
  const [size, setSize] = useState<"comfortable" | "large">("comfortable")
  const [chaptersOpen, setChaptersOpen] = useState(false)
  const note = useCourtProgress()
  const firstScene = useRef<HTMLHeadingElement>(null)
  const lastScene = useRef<HTMLHeadingElement>(null)
  const recap = useMemo(() => courtRecap(note, voyage), [note, voyage])
  const book = useMemo(() => buildStorybook({ title, messages }), [title, messages])

  function jump(number: number) {
    document.getElementById(`storybook-chapter-${number}`)?.scrollIntoView({ block: "start" })
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="flex h-[100dvh] max-h-[100dvh] w-full min-w-0 max-w-full flex-col overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="storybook-no-print px-4">
          <SheetTitle>Storybook</SheetTitle>
          <SheetDescription className="sr-only">
            Review your tale, choose a text size and jump to a chapter.
          </SheetDescription>
        </SheetHeader>
        <article
          id="storybook-print"
          className="storybook-surface min-w-0 max-w-full break-words bg-[#241c16] px-4 py-4 text-[#f6f0e6]"
          data-storybook-face={face}
          data-storybook-size={size}
        >
          <div className="storybook-no-print mb-4 flex min-w-0 flex-wrap gap-2">
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Typeface">
              {(["serif", "sans"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={face === id}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
                  onClick={() => setFace(id)}
                >
                  {id === "serif" ? "Serif" : "Sans"}
                </button>
              ))}
            </div>
            <div className="flex min-w-0 flex-wrap gap-2" role="group" aria-label="Text size">
              {(["comfortable", "large"] as const).map((id) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={size === id}
                  className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
                  onClick={() => setSize(id)}
                >
                  {id === "comfortable" ? "Comfortable" : "Large"}
                </button>
              ))}
            </div>
            {book.chapters.length > 0 && (
              <button
                type="button"
                className="inline-flex min-h-11 items-center rounded-md border border-border px-3 text-base"
                onClick={() => {
                  if (typeof window !== "undefined") window.print()
                }}
              >
                Print / Save PDF
              </button>
            )}
          </div>
          <h1 className="break-words text-2xl">{book.title}</h1>
          {recap.length > 0 && (
            <details
              className="storybook-no-print mt-4 rounded-lg border border-[#d6b78480] px-4"
              open={!book.chapters.length}
            >
              <summary className="cursor-pointer py-3 font-medium text-[#ffdaa1]">
                Tideglass · Saved scenes
              </summary>
              <section aria-label="Saved scenes" className="space-y-5 pb-5">
                <p className="text-sm">
                  From your journal. These pages stay out of the printed transcript.
                </p>
                {recap.length > 1 && (
                  <button
                    type="button"
                    className="min-h-11 text-left text-base text-[#ffdaa1] underline underline-offset-4"
                    onClick={() => lastScene.current?.focus()}
                  >
                    Jump to latest saved scene
                  </button>
                )}
                {recap.map((page, index) => (
                  <section key={page.title} className="space-y-2">
                    <h2
                      ref={
                        index === 0
                          ? firstScene
                          : index === recap.length - 1
                            ? lastScene
                            : undefined
                      }
                      tabIndex={-1}
                      className="text-xl focus:outline-2 focus:outline-offset-2 focus:outline-[#ffdaa1]"
                    >
                      {page.title}
                    </h2>
                    <p className="italic text-[#ecd0a8]">{placeLabel(page.byline)}</p>
                    <p>{page.prose}</p>
                  </section>
                ))}
                {recap.length > 1 && (
                  <button
                    type="button"
                    className="min-h-11 text-left text-base text-[#ffdaa1] underline underline-offset-4"
                    onClick={() => firstScene.current?.focus()}
                  >
                    Back to first saved scene
                  </button>
                )}
              </section>
            </details>
          )}
          {book.chapters.length > 0 && (
            <p className="mt-1 break-words">
              {book.wordCount} words · {book.readingMinutes} min read
            </p>
          )}
          {book.chapters.length > 0 && (
            <div className="storybook-no-print mt-3">
              <button
                type="button"
                className="inline-flex min-h-11 w-full items-center text-base"
                aria-expanded={chaptersOpen}
                onClick={() => setChaptersOpen((open) => !open)}
              >
                Chapters
              </button>
              {chaptersOpen ? (
                <nav aria-label="Chapters" className="min-w-0">
                  {book.chapters.map((chapter) => (
                    <button
                      key={chapter.number}
                      type="button"
                      className="flex min-h-11 w-full items-center text-left text-base break-words"
                      onClick={() => jump(chapter.number)}
                    >
                      {chapter.title}
                    </button>
                  ))}
                </nav>
              ) : null}
            </div>
          )}
          {book.chapters.length === 0
            ? !recap.length && <p className="mt-4">No story pages yet.</p>
            : book.chapters.map((chapter) => (
                <section
                  key={chapter.number}
                  id={`storybook-chapter-${chapter.number}`}
                  className="storybook-chapter mt-6 min-w-0"
                >
                  <h2 className="break-words">{chapter.title}</h2>
                  {chapter.entries.map((entry) => (
                    <p
                      key={entry.id}
                      className={
                        entry.kind === "action"
                          ? "storybook-action mt-3 break-words italic"
                          : "mt-3 break-words"
                      }
                    >
                      {entry.text}
                    </p>
                  ))}
                </section>
              ))}
          <button
            type="button"
            className="storybook-no-print mt-6 inline-flex min-h-11 w-full items-center justify-center rounded-md border border-border text-base"
            onClick={() => onOpenChange(false)}
          >
            Close
          </button>
        </article>
      </SheetContent>
    </Sheet>
  )
}
