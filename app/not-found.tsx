import type { Metadata } from "next"
import Link from "next/link"
import styles from "./not-found.module.css"

export const metadata: Metadata = {
  title: "Page not found",
  description: "This page is not in Eldoria.",
  robots: { index: false, follow: false },
}

export default function NotFound() {
  return (
    <main className={styles.page}>
      <section className={styles.card} aria-labelledby="not-found-title">
        <p className={styles.kicker}>Eldoria Realms</p>
        <h1 id="not-found-title" className={styles.title}>
          This page is not on the map
        </h1>
        <p className={styles.copy}>The path you followed does not lead anywhere in Eldoria.</p>
        <Link href="/" className={styles.back}>
          Back to Eldoria
        </Link>
      </section>
    </main>
  )
}
