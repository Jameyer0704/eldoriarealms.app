"use client"

import type { ReactNode } from "react"
import styles from "./shell.module.css"
import { cn } from "@/lib/utils"

export function EldoriaAppShell({
  title,
  children,
  dock,
  headerActions,
  className,
}: {
  title: string
  children: ReactNode
  dock?: ReactNode
  headerActions?: ReactNode
  className?: string
}) {
  return (
    <div className={cn(styles.appShell, className)} data-testid="eldoria-app-shell">
      <header className={styles.header}>
        <h1 className={styles.title}>{title}</h1>
        {headerActions}
      </header>
      <main className={cn(styles.main, dock ? styles.mainWithDock : undefined)}>{children}</main>
      {dock}
    </div>
  )
}