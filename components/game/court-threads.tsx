"use client"

import { ReplyControls } from "@/components/game/command-form"

import { useImperativeHandle, useRef, useState, type Ref } from "react"
import { BookOpen } from "lucide-react"
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetDescription,
  SheetTrigger,
} from "@/components/ui/sheet"
import { courtThreads, type TideSave } from "@/lib/game/tideglass"
import { useCourtProgress } from "./court-progress"
import { WitnessInterlude } from "./witness-interlude"
import { FinchPage } from "./glass-finch"
import { CourtNote, TideJournal } from "./tideglass"

export function CourtThreads({
  save,
  blocked,
  hasDraft,
  onDraft,
  onReturn,
  openRef,
}: {
  save: TideSave
  blocked: boolean
  hasDraft: boolean
  onDraft: (text: string) => void
  onReturn: () => void
  openRef?: Ref<() => void>
}) {
  const [open, setOpen] = useState(false)
  const requested = useRef<{ prompt?: string } | null>(null)
  useImperativeHandle(openRef, () => () => {
    requested.current = {}
    setOpen(true)
  }, [])
  const prompts = courtThreads(save)
  const note = useCourtProgress()
  const scene = note?.crossing
  const quest = note?.finch
  const ready = !!note?.returnLetter?.answered || !!quest?.chosen
  const status = quest?.homecoming
    ? "Harbor signal"
    : quest && ready
      ? quest.delivered
        ? "Finch delivered · Revisit"
        : "Glass Finch"
      : scene?.route
        ? scene.spent
          ? "Morning letter"
          : scene.route.item
        : scene
          ? "New crossing"
          : "Postscript"
  function draft(prompt: string) {
    if (blocked || hasDraft) return
    requested.current = { prompt }
    setOpen(false)
  }
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="mx-auto flex min-h-11 shrink-0 items-center gap-2 rounded-md px-4 text-sm text-primary underline-offset-4 hover:underline">
        <BookOpen aria-hidden size={16} /> Tideglass journal
        {note && <span className="text-teal-200">· {status}</span>}
      </SheetTrigger>
      <SheetContent
        side="bottom"
        className="max-h-[92dvh] overflow-y-auto bg-[#10141f] text-stone-100"
        onCloseAutoFocus={(event) => {
          const request = requested.current
          requested.current = null
          if (!request || blocked || (request.prompt && hasDraft)) return
          const { prompt } = request
          event.preventDefault()
          if (prompt) onDraft(prompt)
          else onReturn()
        }}
      >
        <div className="mx-auto w-full max-w-[38rem] px-4 pb-6">
          <SheetHeader className="px-0">
            <SheetTitle className="font-display text-2xl text-amber-200">
              From the quay to court
            </SheetTitle>
            <SheetDescription className="text-stone-300">
              {hasDraft
                ? "Your draft is safe. Clear the action field to use a suggestion."
                : blocked
                  ? "Finish the current turn to use a suggestion."
                  : "Choose a thought to edit in the action field. You decide when to send it."}
            </SheetDescription>
          </SheetHeader>
          <ReplyControls label="Journal command">
            {quest && (
              <FinchPage
                quest={quest}
                blocked={blocked || hasDraft}
                draft={draft}
                expanded={ready}
                onReturn={() => {
                  requested.current = {}
                  setOpen(false)
                }}
              />
            )}
            {note && <CourtNote note={note} blocked={blocked || hasDraft} draft={draft} />}
            {note?.returnLetter?.answered && <WitnessInterlude save={save} />}
            <div className="grid gap-2 pb-4">
              {prompts.map((prompt) => (
                <button
                  key={prompt}
                  data-reply={prompt}
                  type="button"
                  disabled={blocked || hasDraft}
                  className="min-h-11 rounded-xl border border-amber-200/30 p-3 text-left text-base leading-relaxed text-amber-100 hover:bg-amber-100/10 disabled:opacity-60"
                  onClick={() => draft(prompt)}
                >
                  {prompt}
                </button>
              ))}
            </div>
            <TideJournal
              save={save}
              note={note}
              onReply={note ? undefined : draft}
              blocked={blocked || hasDraft}
            />
          </ReplyControls>
        </div>
      </SheetContent>
    </Sheet>
  )
}
