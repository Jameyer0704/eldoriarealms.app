import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, BookOpen, ChevronDown } from "lucide-react"
import { bestiary } from "./catalog"
import { CreatureIndex } from "./creature-index"
import styles from "./bestiary.module.css"

export const metadata: Metadata = {
  title: "Bestiary | Eldoria",
  description:
    "Browse the creatures of Eldoria by name, type and challenge rating. Read field notes and compare typical stats.",
}

export default function BestiaryPage() {
  return (
    <main className={styles.guide}>
      <header className={styles.hero}>
        <div className={styles.wrap}>
          <Link className={styles.home} href="/" prefetch={false}>
            <ArrowLeft size={17} aria-hidden /> Eldoria
          </Link>
          <h1>Bestiary</h1>
          <p>Open an entry for field notes and hit dice. Stats in your encounter may vary.</p>
        </div>
      </header>

      <div className={styles.wrap}>
        <details className={styles.key}>
          <summary>
            <BookOpen size={18} aria-hidden />
            Reading the stats
            <ChevronDown size={16} aria-hidden />
          </summary>
          <dl>
            <div>
              <dt>Armor class (AC)</dt>
              <dd>A higher number means a creature is harder to hit.</dd>
            </div>
            <div>
              <dt>Average hit points (HP)</dt>
              <dd>Typical health for this creature. Individual rolls can differ.</dd>
            </div>
            <div>
              <dt>Challenge rating (CR)</dt>
              <dd>A rough measure of difficulty. A rating of 1/2 sits between 1/4 and 1.</dd>
            </div>
            <div>
              <dt>Hit dice</dt>
              <dd>
                The dice used to estimate health. For 2d8+2, roll two eight-sided dice and add two.
              </dd>
            </div>
          </dl>
        </details>

        <CreatureIndex creatures={bestiary} />
      </div>
    </main>
  )
}
