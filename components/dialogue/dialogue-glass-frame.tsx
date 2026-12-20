import type { ReactNode } from "react"
import styles from "./dialogue.module.css"
import { cn } from "@/lib/utils"

export function DialogueGlassFrame({
  children,
  className,
  header,
  atmosphere,
}: {
  children: ReactNode
  className?: string
  header?: ReactNode
  atmosphere?: string | null
}) {
  return (
    <section className={cn(styles.glassFrame, className)} data-testid="dialogue-glass-frame">
      {header ? <div className={styles.header}>{header}</div> : null}
      {atmosphere ? (
        <p className={styles.atmosphere}>{atmosphere}</p>
      ) : null}
      {children}
    </section>
  )
}