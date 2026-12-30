import type { ReactNode } from "react"
import Link from "next/link"
import { SiteFooter } from "@/components/legal/site-footer"
import styles from "./auth-shell.module.css"

type AuthShellProps = {
  title: string
  description?: string
  children: ReactNode
}

export function AuthShell({ title, description, children }: AuthShellProps) {
  return (
    <div className={styles.shell}>
      <main className={styles.spread}>
        <div className={styles.cover}>
          <Link href="/" className={styles.brand}>
            Eldoria
          </Link>
          <div className={styles.caption} aria-hidden="true">
            <span>An illustrated fantasy romance</span>
            The world of Eldoria
          </div>
        </div>
        <div className={styles.paper}>
          <div className={styles.page}>
            <div className={styles.flourish} aria-hidden="true">
              <svg viewBox="0 0 96 24" width="96" height="24" fill="none" stroke="currentColor">
                <path d="M0 12h12c10 0 11-6 18-6 6 0 5 9-1 7s1-8 6-3l5 5m56-3H84c-10 0-11-6-18-6-6 0-5 9 1 7s-1-8-6-3l-5 5" />
                <path d="m48 1 2 8 6 3-6 2-2 9-2-9-6-2 6-3Z" fill="currentColor" />
              </svg>
            </div>
            <h1>{title}</h1>
            {description && <p className={styles.intro}>{description}</p>}
            {children}
          </div>
        </div>
      </main>
      <SiteFooter />
      <div className={styles.cookieBannerSpacer} aria-hidden="true" />
    </div>
  )
}
