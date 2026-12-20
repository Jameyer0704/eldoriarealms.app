"use client"

import { useMemo } from "react"
import { CartoonPaperDoll } from "@/components/character/cartoon-paper-doll"
import { resolveCreatorPreview, type CreatorPreviewInput } from "@/lib/character-creator/preview-manifest"
import { cn } from "@/lib/utils"

export function LivePortraitPreview({
  input,
  className,
  breathe = true,
  variant = "full",
}: {
  input: CreatorPreviewInput
  className?: string
  breathe?: boolean
  variant?: "full" | "bust"
}) {
  const { layers, colors } = useMemo(() => resolveCreatorPreview(input), [input])
  const isBust = variant === "bust"
  return (
    <section
      aria-label="Live hero preview"
      className={cn(
        "rounded-2xl border border-primary/25 bg-gradient-to-b from-primary/[0.06] to-card/40 shadow-[inset_0_1px_0_oklch(1_0_0/0.05)]",
        isBust ? "overflow-hidden p-2" : "p-3",
        className,
      )}
    >
      <div
        className={cn(
          "relative mx-auto w-full",
          isBust ? "h-28 w-28 overflow-hidden rounded-xl" : "aspect-[2/3] max-h-[min(52dvh,420px)] max-w-[280px]",
        )}
      >
        <div className={cn(isBust && "absolute inset-x-0 top-0 h-[165%] w-full")}>
          <CartoonPaperDoll
            layers={layers}
            colors={colors}
            breathe={breathe && !isBust}
            className="h-full w-full"
          />
        </div>
      </div>
      {!isBust ? (
        <p className="mt-2 text-center text-xs text-muted-foreground">Portrait updates as you choose look and kit.</p>
      ) : null}
    </section>
  )
}