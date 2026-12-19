"use client"

import { Sparkles } from "lucide-react"
import styles from "./board-shell.module.css"

export interface BoardCreatorEntryProps {
  onOpenCreator: () => void
  label?: string
}

export function BoardCreatorEntry({
  onOpenCreator,
  label = "Customize hero",
}: BoardCreatorEntryProps) {
  return (
    <div className={styles.creatorRow}>
      <button
        type="button"
        data-testid="board-creator-entry"
        className="inline-flex min-h-11 min-w-11 items-center gap-2 rounded-xl border border-[var(--el-outline)] bg-[var(--el-glass)] px-3 text-sm text-foreground"
        onClick={onOpenCreator}
      >
        <Sparkles aria-hidden className="size-4 text-primary" />
        {label}
      </button>
    </div>
  )
}