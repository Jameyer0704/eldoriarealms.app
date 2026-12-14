import type React from "react"
import { cn } from "@/lib/utils"

export function PageFrame({
  children,
  width = "page",
}: {
  children: React.ReactNode
  width?: "prose" | "page"
}) {
  return (
    <div className="min-h-[100dvh] overflow-x-hidden bg-background text-foreground">
      <div
        className={cn(
          "mx-auto w-full min-w-0 px-4 py-10 lg:py-16",
          "pt-[max(2.5rem,env(safe-area-inset-top))] pb-[max(2.5rem,env(safe-area-inset-bottom))]",
          width === "prose" ? "max-w-xl" : "max-w-5xl",
        )}
      >
        {children}
      </div>
    </div>
  )
}