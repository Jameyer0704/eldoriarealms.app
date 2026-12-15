"use client"

import { useRef, useState } from "react"
import { HarborSprite } from "../character/harbor-sprite"
import { WorldCompanion, WorldItem } from "./world-props"
import { WorldBackdrop } from "./world-backdrop"
import { WorldBattle } from "./world-battle"
import { HarborRoutes } from "./harbor-routes"
import { stops } from "@/lib/game/world-view"
import { STARTER_SCENARIOS } from "@/lib/game/starter-scenarios"
import type { BattleBeat, Place } from "@/lib/game/world-view"
import styles from "./world-scene.module.css"

export interface WorldSceneProps {
  place: Place
  location: string
  hero: string
  look?: string
  ancestry?: string
  companion?: string
  together?: boolean
  item?: string
  beat: string
  battle?: {
    enemy: string
    boss: boolean
    hp: number
    maxHp: number
    event: BattleBeat
  }
}

export function WorldScene(props: WorldSceneProps) {
  const { place, location, hero, look, ancestry, companion, together, item, beat, battle } = props
  return (
    <figure className={styles.view} aria-label={location} data-place={place}>
      <div className={styles.art}><WorldBackdrop place={place} /></div>
      {battle ? (
        <WorldBattle {...battle} hero={hero} look={look} ancestry={ancestry} beat={beat} />
      ) : (
        <div key={place + (companion ?? "") + (together ? "dance" : "")}
          className={styles.actors} data-pair={!!companion} data-dance={!!companion && !!together}>
          <div className={styles.traveler}>
            <HarborSprite actor="hero" look={look} ancestry={ancestry} size={114} />
          </div>
          {companion && <div className={styles.partner}>
            <WorldCompanion name={companion} size={112} />
          </div>}
          {item && <div className={styles.prize} key={item} aria-label={item} role="img">
            <WorldItem name={item} size={60} />
          </div>}
        </div>
      )}
      {battle && item && <div className={styles.prize} role="img" aria-label={item}>
        <WorldItem name={item} size={60} />
      </div>}
      <figcaption className={styles.caption}>
        <span>{hero}</span>
        <span>{location}</span>
        {(companion || battle) && <span>{battle?.enemy ?? companion}</span>}
      </figcaption>
    </figure>
  )
}

// Opening the reader never submits an action or replays a completed strike.
export function StoryStage({travel, blocked, ...props}: WorldSceneProps & {
  travel?: (location: string) => void
  blocked?: boolean
}) {
  const [folded, setFolded] = useState(false)
  const full = useRef<HTMLDialogElement>(null)
  const chart = useRef<HTMLDialogElement>(null)
  const { place, location } = props
  const stop = location === stops[place] && (place === "tower" || place === "garden" || place === "quay" || place === "tavern")
    ? place : undefined
  return (
    <section className={styles.dock} data-folded={folded} aria-label="Living scene">
      {!folded && <WorldScene {...props} />}
      <button type="button" className={styles.fold} aria-expanded={!folded}
        onClick={() => setFolded(!folded)}>{folded ? "Show scene" : "Hide scene"}</button>
      {!folded && <button type="button" className={styles.expand} aria-label="Enlarge scene"
        onClick={() => full.current?.showModal()}><span aria-hidden>⛶</span></button>}
      {travel && <>
        <button type="button" className={styles.mapButton} aria-haspopup="dialog"
          onClick={() => chart.current?.showModal()}>Map</button>
        <dialog ref={chart} aria-label="Eldoria travel map" className={styles.map}>
          <h2>Where to next?</h2>
          <p>{props.hero} · {location}</p>
          <HarborRoutes at={stop} look={props.look} ancestry={props.ancestry} pending={!!blocked} travel={id => {
            if (blocked) return
            chart.current?.close()
            travel(stops[id])
          }} />
          <p>{blocked ? "Finish your current move or clear your draft to travel."
            : "Choose a destination to prepare your move. Send it when ready."}</p>
          <details className={styles.roads}>
            <summary>Beyond the harbor</summary>
            {STARTER_SCENARIOS.map(realm => (
              <button key={realm.id} type="button" disabled={blocked || location === realm.location}
                aria-current={location === realm.location ? "location" : undefined}
                onClick={() => { chart.current?.close(); travel(realm.location) }}>
                {realm.location}
                <small>{location === realm.location ? "You’re here" : realm.tagline}</small>
              </button>
            ))}
          </details>
          <button type="button" onClick={() => chart.current?.close()}>Back to story</button>
        </dialog>
      </>}
      <dialog ref={full} aria-label="Scene viewer" className={styles.viewer}>
        <WorldScene {...props} />
        <button type="button" onClick={() => full.current?.close()}>Return to story</button>
      </dialog>
    </section>
  )
}
