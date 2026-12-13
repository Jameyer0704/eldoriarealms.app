"use client"

import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet"
import { QUICK_REFERENCE } from "@/lib/game/quick-reference"

export function QuickReferenceModal({
  open,
  onOpenChange,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side="bottom"
        className="max-h-[100dvh] overflow-y-auto overflow-x-hidden pb-[max(1rem,env(safe-area-inset-bottom))]"
      >
        <SheetHeader>
          <SheetTitle>How to play</SheetTitle>
        </SheetHeader>
        <div className="min-w-0 max-w-full space-y-4 overflow-x-hidden px-4 pb-4">
          {QUICK_REFERENCE.map((section) => (
            <section key={section.id} className="min-w-0 space-y-2">
              <h2 className="font-display text-base text-foreground break-words">{section.title}</h2>
              {section.paragraphs.map((paragraph) => (
                <p key={paragraph.slice(0, 40)} className="text-base text-muted-foreground break-words">
                  {paragraph}
                </p>
              ))}
            </section>
          ))}
          <button
            type="button"
            className="min-h-11 w-full text-base rounded-md border border-border"
            onClick={() => onOpenChange(false)}
          >
            Close
          </button>
        </div>
      </SheetContent>
    </Sheet>
  )
}