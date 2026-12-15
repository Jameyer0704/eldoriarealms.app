"use client"

import { useRef, useState } from "react"
import { HarborSprite } from "../character/harbor-sprite"
import { WorldCompanion, WorldItem } from "./world-props"
import { WorldBackdrop } from "./world-backdrop"
import { WorldBattle } from "./world-battle"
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
export function StoryStage(props: WorldSceneProps) {
  const [folded, setFolded] = useState(false)
  const full = useRef<HTMLDialogElement>(null)
  return (
    <section className={styles.dock} data-folded={folded} aria-label="Living scene">
      {!folded && <WorldScene {...props} />}
      <button type="button" className={styles.fold} aria-expanded={!folded}
        onClick={() => setFolded(!folded)}>{folded ? "Show scene" : "Hide scene"}</button>
      {!folded && <button type="button" className={styles.expand} aria-label="Enlarge scene"
        onClick={() => full.current?.showModal()}><span aria-hidden>⛶</span></button>}
      <dialog ref={full} aria-label="Scene viewer" className={styles.viewer}>
        <WorldScene {...props} />
        <button type="button" onClick={() => full.current?.close()}>Return to story</button>
      </dialog>
    </section>
  )
}
