"use client"

import type { ReactNode } from "react"
import styles from "./board-shell.module.css"
import { cn } from "@/lib/utils"

export interface BoardPlayLayoutProps {
  creatorEntry?: ReactNode
  sceneBand?: ReactNode
  children: ReactNode
  className?: string
}

export function BoardPlayLayout({
  creatorEntry,
  sceneBand,
  children,
  className,
}: BoardPlayLayoutProps) {
  return (
    <div
      className={cn(styles.playShell, className)}
      data-testid="board-play-layout"
    >
      {creatorEntry}
      {sceneBand}
      <div className={styles.storyColumn}>{children}</div>
    </div>
  )
}