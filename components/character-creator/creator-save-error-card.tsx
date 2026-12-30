"use client"

import { AlertCircle } from "lucide-react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

export function CreatorSaveErrorCard({
  onRetry,
  retryName,
  disabled,
  className,
}: {
  onRetry?: () => void
  retryName?: string
  disabled?: boolean
  className?: string
}) {
  return (
    <div
      role="alert"
      className={cn(
        "rounded-[var(--radius-lg,0.875rem)] border p-4",
        "border-[color:var(--el-danger,#F08A80)]/35 bg-[color:var(--el-glass,rgba(22,30,44,0.86))] backdrop-blur-[14px]",
        className,
      )}
    >
      <div className="flex gap-3">
        <AlertCircle className="size-5 shrink-0 text-[color:var(--el-danger,#F08A80)]" aria-hidden />
        <div className="min-w-0 flex-1 space-y-3">
          <p className="text-base leading-relaxed text-[color:var(--el-text,#F6ECDC)]">
            {retryName
              ? "Couldn’t confirm your hero was saved. Retry without starting a new adventure."
              : "We couldn't save your hero just yet. Your choices are still here — retry to try again without starting over."}
          </p>
          {onRetry ? (
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 w-full sm:w-auto"
              disabled={disabled}
              onClick={onRetry}
            >
              Retry save{retryName && <span className="truncate"> for {retryName}</span>}
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}
