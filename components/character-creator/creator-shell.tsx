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
    <div className={cn("flex h-[100dvh] flex-col overflow-hidden overflow-x-clip bg-[var(--el-bg)]", className)}>
      <div className="mx-auto flex h-full w-full max-w-xl flex-col px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1rem,calc(env(safe-area-inset-bottom)+var(--eldoria-cookie-banner-height,0px)))] sm:max-w-3xl lg:max-w-6xl lg:px-10">
        <div className="flex min-h-0 flex-1 flex-col lg:flex-row lg:gap-8">{children}</div>
        {footer ? (
          <div className="sticky bottom-0 z-10 min-h-20 shrink-0 border-t border-[var(--el-border)] bg-[var(--el-bg)]/95 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 backdrop-blur-sm">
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
        <aside className="hidden min-h-0 lg:flex lg:w-[400px] lg:shrink-0 lg:flex-col lg:overflow-y-auto lg:pt-6">
          <div className="sticky top-[max(1rem,env(safe-area-inset-top))]">{aside}</div>
        </aside>
      ) : null}
      <div className="flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto overflow-x-hidden">{children}</div>
    </>
  )
}
