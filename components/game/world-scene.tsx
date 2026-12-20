"use client"

import { useRef, useState, type ReactNode } from "react"
import { ExploreBoardMount, type ExploreBoardMountProps } from "@/components/explore/explore-board-mount"
import type { InventoryItem } from "@/lib/types"
import { HarborSprite } from "../character/harbor-sprite"
import { WorldCompanion, WorldItem } from "./world-props"
import { LocationPlate } from "@/components/art/location-plate"
import { resolveLocationId } from "@/lib/game/locations"
import { WorldBattle } from "./world-battle"
import { commandText } from "@/lib/game/action-commands"
import { chartDestination, mapName, runMapNavigation } from "@/lib/game/explore/map-commands"
import { CommandForm, navigateButtons } from "./command-form"
import { HarborRoutes, harborStops } from "./harbor-routes"
import { stops, travelDestinations } from "@/lib/game/world-view"
import { placeLabel, savedPlace } from "@/lib/game/place-label"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import type { BattleBeat, Place } from "@/lib/game/world-view"
import styles from "./world-scene.module.css"

export interface WorldSceneProps {
  place: Place
  location: string
  timeOfDay?: string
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
  const { place, location, timeOfDay, hero, look, ancestry, companion, together, item, beat, battle } = props
  const locationId = resolveLocationId(location)
  return (
    <figure className={styles.view} aria-label={placeLabel(location)} data-place={place}>
      <div className={styles.art}>
        {locationId ? (
          <LocationPlate
            locationId={locationId}
            timeOfDay={timeOfDay ?? "afternoon"}
            className={styles.plateFill}
            priority
          />
        ) : null}
      </div>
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
        <span>{placeLabel(location)}</span>
        {(companion || battle) && <span>{battle?.enemy ?? companion}</span>}
      </figcaption>
    </figure>
  )
}

// Opening the reader never submits an action or replays a completed strike.
export type { ExploreBoardMountProps }
export { ExploreBoardMount }

export function StoryStage({travel, blocked, inventory, exploreBand, ...props}: WorldSceneProps & {
  inventory?: readonly InventoryItem[]
  travel?: (location: string) => void
  blocked?: boolean
  /** When set, replaces the static `WorldScene` band (explore mode on the living scene). */
  exploreBand?: ReactNode
}) {
  const [folded, setFolded] = useState(false)
  const full = useRef<HTMLDialogElement>(null)
  const chart = useRef<HTMLDialogElement>(null)
  const [chartOpen, setChartOpen] = useState(false)
  return (
    <section className={styles.dock} data-folded={folded} aria-label="Living scene">
      {!folded && (exploreBand ?? <WorldScene {...props} />)}
      <button type="button" className={styles.fold} aria-expanded={!folded}
        onClick={() => setFolded(!folded)}>{folded ? "Show scene" : "Hide scene"}</button>
      {!folded && <button type="button" className={styles.expand} aria-label="Enlarge scene"
        onClick={() => full.current?.showModal()}><span aria-hidden>⛶</span></button>}
      {travel && <>
        <button type="button" className={styles.mapButton} aria-haspopup="dialog"
          onClick={() => {
            setChartOpen(true)
            chart.current?.showModal()
            chart.current?.scrollTo(0, 0)
          }}>Map</button>
        <dialog ref={chart} onClose={() => setChartOpen(false)} aria-label="Eldoria travel map" className={styles.map}>
          <h2>Where to next?</h2>
          {chartOpen && <TravelGuide
            hero={props.hero} location={props.location} look={props.look} ancestry={props.ancestry}
            inventory={inventory} blocked={blocked} onClose={() => chart.current?.close()} travel={name => {
              chart.current?.close()
              travel(name)
            }}
          />}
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

export function TravelGuide({ hero, location, look, ancestry, inventory = [], travel, blocked, onClose, onLandmarks }: {
  hero: string
  location: string
  look?: string
  ancestry?: string
  inventory?: readonly InventoryItem[]
  travel: (destination: string) => void
  onClose?: () => void
  onLandmarks?: () => void
  blocked?: boolean
}) {
  const [showRoads, setShowRoads] = useState(() => travelDestinations.some(realm => realm.location === location))
  const [showPack, setShowPack] = useState(false)
  const stop = (["tower", "garden", "quay", "tavern"] as const).find(id => savedPlace(location) === stops[id])
  const carried = inventory.filter(item => item.quantity > 0)
  function prepare(destination: string) {
    if (blocked) return "Finish your current move or clear your draft to travel."
    if (savedPlace(destination) === savedPlace(location)) return "You’re already here."
    travel(placeLabel(destination))
    return true
  }
  function route(text: string) {
    const command = commandText(text)
    if (runMapNavigation(text, onClose, onLandmarks)) return true
    if (command === "beyond the harbor" || command === "regions") {
      setShowRoads(!showRoads)
      return true
    }
    if (command === "travel pack") {
      setShowPack(!showPack)
      return true
    }
    const { name } = chartDestination(text)
    const harbor = harborStops.find(h => [h.name, stops[h.id], placeLabel(stops[h.id])].some(n => mapName(n) === name))
    const destination = harbor ? stops[harbor.id] : travelDestinations.find(realm => mapName(realm.location) === name)?.location
    return destination ? prepare(destination) : false
  }
  return (
    <section className={styles.guide} aria-label="Travel with your hero">
      <p>{hero} · {placeLabel(location)}</p>
      <HarborRoutes at={stop} look={look} ancestry={ancestry} pending={!!blocked} travel={id => prepare(stops[id])} />
      <p>{blocked ? "Finish your current move or clear your draft to travel."
        : "Choose a destination to prepare your move. Send it when ready."}</p>
      <CommandForm label="Prepare a route" run={route}
        hint="Type a destination to draft a move, Beyond the harbor to view regions, or Travel pack." />
      <details onKeyDown={event => navigateButtons(event)} className={styles.roads} open={showRoads} onToggle={e => setShowRoads(e.currentTarget.open)}>
        <summary>Beyond the harbor · {travelDestinations.length} regions</summary>
        {showRoads && travelDestinations.map(realm => {
          const contact = npcDefinitionById(realm.companionId)
          const here = location === realm.location
          return (
            <button key={realm.id} type="button" disabled={blocked || here}
              aria-current={here ? "location" : undefined}
              onClick={() => prepare(realm.location)}>
              <span className={styles.seal} aria-hidden>
                {here ? <HarborSprite actor="hero" look={look} ancestry={ancestry} size={48} />
                  : contact ? <WorldCompanion name={contact.name} size={48} /> : <WorldItem name="Map" />}
              </span>
              <span>
                <strong>{realm.location}</strong>
                <small>{here ? "You’re here" : realm.tagline}</small>
                {contact && <span className={styles.contact}>Local contact · {contact.name}</span>}
              </span>
            </button>
          )
        })}
      </details>
      <details open={showPack} className={styles.pack} onToggle={event => setShowPack(event.currentTarget.open)}>
        <summary>Travel pack · {carried.length ? carried.length + (carried.length === 1 ? " item" : " items") : "Empty"}</summary>
        {showPack && (carried.length ? (
          <ul>
            {carried.map(item => (
              <li key={item.id}>
                <WorldItem name={item.item_name} size={32} />
                <span>{item.item_name}{item.quantity > 1 ? " × " + item.quantity : ""}
                  {item.is_equipped && <small>Equipped</small>}
                </span>
              </li>
            ))}
          </ul>
        ) : <p>Items you collect will travel with you.</p>)}
      </details>
    </section>
  )
}
