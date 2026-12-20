"use client"

import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

export function CreatorShell({
  children,
  footer,
  className,
}: {
  children: ReactNode
  footer?: ReactNode
  className?: string
}) {
  return (
    <div className={cn("min-h-[100dvh] overflow-x-hidden bg-background", className)}>
      <div className="mx-auto flex min-h-[100dvh] w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,env(safe-area-inset-bottom))] sm:max-w-3xl lg:max-w-5xl lg:flex-row lg:gap-8">
        {children}
        {footer ? (
          <div className="sticky bottom-0 z-10 shrink-0 border-t border-border/60 bg-background/95 pb-[max(0.25rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm lg:hidden">
            {footer}
          </div>
        ) : null}
      </div>
    </div>
  )
}

export function CreatorMain({
  children,
  aside,
}: {
  children: ReactNode
  aside?: ReactNode
}) {
  return (
    <>
      {aside ? (
        <aside className="hidden lg:flex lg:w-[min(360px,32vw)] lg:shrink-0 lg:flex-col lg:pt-6">
          <div className="sticky top-[max(1rem,env(safe-area-inset-top))]">{aside}</div>
        </aside>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col">{children}</div>
    </>
  )
}