"use client"

import type React from "react"
import { useRef, useState } from "react"
import { useHydrated } from "@/hooks/useHydrated"
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet"

export function DisclosureSheet({
  trigger,
  title,
  children,
  open: controlledOpen,
  onOpenChange: controlledOnOpenChange,
}: {
  trigger: React.ReactNode
  title: string
  children: React.ReactNode
  open?: boolean
  onOpenChange?: (open: boolean) => void
}) {
  const previousFocus = useRef<HTMLElement | null>(null)
  const interactive = useHydrated()
  const [internalOpen, setInternalOpen] = useState(false)
  const open = controlledOpen ?? internalOpen
  const setOpen = controlledOnOpenChange ?? setInternalOpen

  return (
    <>
      <button
        type="button"
        disabled={!interactive}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="inline-flex min-h-11 items-center rounded-md text-base text-muted-foreground underline-offset-4 hover:text-foreground hover:underline focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        onClick={() => setOpen(true)}
      >
        {trigger}
      </button>
      <Sheet open={open} onOpenChange={setOpen}>
        <SheetContent
          side="bottom"
          aria-describedby={undefined}
          onOpenAutoFocus={() => {
            previousFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null
          }}
          onCloseAutoFocus={(event) => {
            if (previousFocus.current?.isConnected) {
              event.preventDefault()
              previousFocus.current.focus()
            }
          }}
          className="h-[100dvh] max-h-[100dvh] overflow-y-auto overflow-x-hidden pt-[max(1rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))]"
          style={{ transitionDuration: "var(--dur-court)", transitionTimingFunction: "var(--ease-court)" }}
        >
          <SheetHeader>
            <SheetTitle>{title}</SheetTitle>
          </SheetHeader>
          <div className="min-w-0 max-w-full overflow-x-hidden break-words px-1 pb-6">{children}</div>
        </SheetContent>
      </Sheet>
    </>
  )
}
