"use client"

import Link from "next/link"
import { ArrowUpRight, Compass } from "lucide-react"
import { WORLD_REALMS } from "@/lib/seo/world-realms"
import styles from "./tide-cover.module.css"

const FEATURED = WORLD_REALMS.slice(0, 6)
const FOLIOS = ["I", "II", "III", "IV", "V", "VI"]

export function HomeExpanse({ playHref }: { playHref: (scenarioId: string) => string }) {
  return (
    <section aria-labelledby="featured-tales" className={styles.atlas}>
      <div className={styles.atlasIntro}>
        <p className={styles.overline}>The atlas</p>
        <h2 id="featured-tales">Where will you begin?</h2>
        <p>
          Pick a realm and name your hero. The companions you meet can become allies, rivals, or
          something more. Your saved tale keeps the choices you make together.
        </p>
        <Link href="/worlds">
          <Compass size={20} aria-hidden /> Browse all worlds
        </Link>
      </div>
      <ol>
        {FEATURED.map((realm, i) => (
          <li key={realm.slug}>
            <Link href={playHref(realm.scenarioId)} className={styles.realm}>
              <span aria-hidden>{FOLIOS[i]}</span>
              <div>
                <h3>{realm.title}</h3>
                <p>{realm.kicker} · With {realm.companion.name}</p>
              </div>
              <ArrowUpRight size={20} strokeWidth={1.5} aria-hidden />
            </Link>
          </li>
        ))}
      </ol>
    </section>
  )
}
