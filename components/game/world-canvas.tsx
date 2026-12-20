"use client"

import { memo, useId, useImperativeHandle, useLayoutEffect, useRef, useState, type Ref } from "react"
import Image from "next/image"
import { Compass, MapPin, MessageCircle } from "lucide-react"
import { HarborFigure } from "../character/harbor-figure"
import { HarborLandscape, harborRoutes } from "./harbor-landscape"
import { WorldBackdrop } from "./world-backdrop"
import { companionLook, WorldCompanion, WorldItem } from "./world-props"
import { locationScene, mapPinAction } from "@/lib/game/location-scenes"
import { localChart, localMapPaintings, regionPaintings, spriteShift, worldPoints, type MapArea, type MapPoint } from "@/lib/game/world-canvas"
import { commandText, type CommandHandler } from "@/lib/game/action-commands"
import { chartDestination, mapName } from "@/lib/game/explore/map-commands"
import { navigateButtons } from "./command-form"
import { placeLabel } from "@/lib/game/place-label"
import styles from "./world-canvas.module.css"

const localRoads: Record<string, string> = {
  "quay-tower": harborRoutes[0],
  "tower-garden": harborRoutes[1],
  "garden-quay": harborRoutes[2],
  "quay-tavern": "M130 294 Q77 284 83 220",
}

function road(a: MapPoint, b: MapPoint) {
  const forward = localRoads[a.id + "-" + b.id]
  const reverse = localRoads[b.id + "-" + a.id]
  return forward || reverse
    ? { path: forward || reverse, offset: 30, reverse: !!reverse }
    : { path: `M${a.x} ${a.y} Q${(a.x + b.x) / 2} ${(a.y + b.y) / 2 - 36} ${b.x} ${b.y}`, offset: 0, reverse: false }
}

function find(points: MapPoint[], id: string) {
  return points.find(p => p.id === id)!
}

const Artwork = memo(function Artwork({ area, atlas, id }: { area: MapArea; atlas: boolean; id: string }) {
  const [fallback, setFallback] = useState(false)
  const [failedLocal, setFailedLocal] = useState<string | null>(null)
  if (atlas) return (
    <Image alt="" src={fallback ? "/images/world-map.png" : "/images/eldoria-painted-atlas.webp"}
      fill unoptimized={!fallback} sizes="(min-width: 1000px) 70vw, 100vw" className={styles.painting}
      onError={fallback ? undefined : () => setFallback(true)} />
  )
  const scene = localMapPaintings[area]
  if (failedLocal !== scene.src) return (
    <div className={styles.localPainting} data-painted-region={area} aria-hidden="true">
      <Image alt="" src={scene.src} width={1536} height={1024} unoptimized
        style={{ left: -100 * scene.column + "%", top: -100 * scene.row + "%" }}
        onError={() => setFailedLocal(scene.src)} />
    </div>
  )
  if (area === "harbor") return (
    <div className={styles.bay}>
      <HarborLandscape step={id === "tower" ? 1 : id === "garden" ? 2 : 0} />
    </div>
  )
  const painting = regionPaintings[area]
  if (painting) return (
    <div className={styles.landscape}>
      <Image alt="" src={painting} fill sizes="(min-width: 900px) 1100px, 155vw" />
    </div>
  )
  if (area === "emberforge") return <>
    <WorldBackdrop place="ruins" />
    <svg aria-hidden="true" viewBox="0 0 720 480" preserveAspectRatio="none">
      <path fill="#361625" d="M0 260 82 321 118 300 195 388 283 412 361 395 455 421 550 360 618 335 720 234V480H0Z"/>
      <path fill="#b33726" d="M0 332 155 414 275 429 388 414 513 433 671 340 720 333V480H0Z"/>
      <path fill="#ff963a" d="m0 348 129 63 80 39 131 11-125 2L0 379ZM720 343l-79 27-51 56-118 39 132-29 56-49 60-12Z"/>
      <path fill="#ffdf7a" d="M0 362 145 429 0 371ZM720 355l-69 25-49 47 55-41 63-20Z"/>
      <path fill="#271b2b" d="M0 410 88 451 228 480H0ZM720 400 666 431 545 480H720Z"/>
    </svg>
  </>
  return <WorldBackdrop place={localChart(area).art} />
})

type Props = {
  area: MapArea
  id: string
  location: string
  hero: string
  ancestry?: string
  look?: string
  companion?: string
  item?: string
  together: boolean
  busy: boolean
  blocked: boolean
  hasDraft: boolean
  travel: (target: string, typed: boolean) => void
  speak: (name: string, typed: boolean) => void
  commandRef?: Ref<CommandHandler>
  initialMap?: "local" | "atlas"
}

export function WorldCanvas({ area, id, hero, location, look, ancestry, companion, together, item,
  busy, blocked, hasDraft, travel, speak, commandRef, initialMap }: Props) {
  const tip = useId()
  const [wide, setWide] = useState(initialMap === "atlas")
  const [mapOnlyAt, setMapOnlyAt] = useState<string | null>(initialMap ? area + ":" + id : null)
  const [last, setLast] = useState({ area, id })
  const crossing = last.area !== area
  const atlas = wide || crossing
  const local = localChart(area)
  const points = atlas ? worldPoints : local.points
  const current = find(points, atlas ? area : id)
  const sceneKey = area + ":" + id
  const traveler = useRef<SVGGElement>(null)
  const trail = useRef<SVGPathElement>(null)

  useLayoutEffect(() => {
    if (id === last.id && area === last.area) return
    const layer = traveler.current
    const line = trail.current
    const media = window.matchMedia?.("(prefers-reduced-motion: no-preference)")
    const finish = () => {
      setLast({ area, id })
      setWide(false)
      setMapOnlyAt(null)
    }
    const start = points.find(p => p.id === (crossing ? last.area : last.id))
    const screen = line?.ownerSVGElement?.getScreenCTM()
    if (!start || start.id === current.id || !media?.matches || !line?.getTotalLength || !layer?.animate ||
      !screen?.a || !screen.d) {
      finish()
      return
    }
    const route = road(start, current)
    line.setAttribute("d", route.path)
    line.setAttribute("transform", `translate(0 ${route.offset})`)
    let walk: Animation | undefined
    let timer = 0
    try {
      const length = line.getTotalLength()
      const frames = Array.from({ length: 49 }, (_, i) => {
        const pos = line.getPointAtLength(length * (route.reverse ? 1 - i / 48 : i / 48))
        const lift = Math.abs(Math.sin(i * Math.PI / 6)) * 3
        return {
          transform: spriteShift(pos.x - current.x, pos.y + route.offset - current.y - lift, screen.a, screen.d),
        }
      })
      const duration = Math.max(650, Math.min(length * 3, 1450))
      walk = layer.animate(frames, { duration, easing: "ease-in-out" })
      // A walk that never finishes locks every pin on "Arriving…" and hides
      // the tavern interior, which only opens once the hero has arrived.
      let settled = false
      const arrive = () => {
        if (settled) return
        settled = true
        window.clearTimeout(timer)
        finish()
      }
      timer = window.setTimeout(arrive, duration + 80)
      walk.onfinish = arrive
    } catch {
      window.clearTimeout(timer)
      finish()
      return
    }
    media.addEventListener?.("change", finish)
    return () => {
      window.clearTimeout(timer)
      if (walk) {
        walk.onfinish = null
        walk.cancel()
      }
      line.removeAttribute("d")
      media.removeEventListener?.("change", finish)
    }
    // A streamed word or opening the story must never restart the walk.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [area, id, last])

  const walking = crossing || last.id !== id
  const paired = !!companion && !walking
  const confirmedRoom = locationScene(area, id)
  const room = !atlas && !walking && mapOnlyAt !== sceneKey ? confirmedRoom : undefined
  const insideTavern = area === "harbor" && id === "tavern"
  const contacts = room?.contacts ?? []
  const unavailable = blocked || busy || walking
  const paused = "Travel is paused. Finish your current move first."
  function chart(allRegions: boolean) {
    if (walking) return paused
    setMapOnlyAt(sceneKey)
    setWide(allRegions)
    return true
  }
  function pinAction(point: MapPoint, typed: boolean) {
    return mapPinAction({
      atlas, here: point.id === current.id, walking, roomAvailable: !!confirmedRoom,
      blocked: unavailable || (!typed && hasDraft),
    })
  }
  function pick(point: MapPoint, typed: boolean) {
    switch (pinAction(point, typed)) {
      case "enter": setMapOnlyAt(null); return true
      case "travel": travel(point.name, typed); return true
      case "local": return chart(false)
      case "disabled": return point.id === current.id ? "You’re already here." : paused
    }
  }
  function run(text: string) {
    const command = commandText(text)
    if (command === "local map" || command === "open local map") return chart(false)
    if (command === "all regions") return chart(true)
    const contact = [...contacts.map(npc => npc.name), companion].find(name =>
      name && "write to " + commandText(name) === command)
    if (contact) {
      if (unavailable) return "Finish your move before writing."
      speak(contact, true)
      return true
    }
    if (room) {
      if (!insideTavern || command !== "back to harbor docks") return false
      if (unavailable) return paused
      travel("Harbor Docks", true)
      return true
    }
    const { name } = chartDestination(text)
    const point = points.find(p => [p.name, p.label, placeLabel(p.name)].some(label => mapName(label) === name))
    return point ? pick(point, true) : false
  }
  useImperativeHandle(commandRef, () => ({ run }))
  return (
    <section className={styles.stage} aria-label="Explore Eldoria">
      <div className={styles.terrain}>
      <header className={styles.heading}>
        <div aria-live="polite" aria-atomic="true">
          <small>{atlas ? "Eldoria" : area === "harbor" ? "Tideglass Harbor" : find(worldPoints, area).label}</small>
          <strong>{room?.name ?? placeLabel(location)}</strong>
        </div>
        <button type="button" disabled={walking} onClick={() => chart(!room && !atlas)}>
          <Compass size={18} aria-hidden />{room || atlas ? "Local map" : "All regions"}
        </button>
      </header>
      <div className={styles.bounds}>
        {room ? (
          <section className={`${styles.chart} ${styles.interior}`} aria-label={insideTavern ? "Inside the Lantern & Lark" : `At ${room.name}`}>
            <WorldBackdrop place={room.backdrop} />
            <div className={styles.roomLede}>{room.lede}</div>
            <svg className={styles.overlay} viewBox="0 0 720 480" aria-hidden="true">
              <g transform="translate(299 376) scale(1.6)">
                <HarborFigure look={look} ancestry={ancestry} />
              </g>
            </svg>
            {contacts.length > 0 && <div className={styles.roomCast} role="group" aria-label="Local contacts" onKeyDown={event => navigateButtons(event)}>
              {contacts.map(npc => <button key={npc.name} type="button" disabled={unavailable || hasDraft}
                onClick={() => speak(npc.name, false)} aria-label={`Write to ${npc.name}`} title={npc.line}>
                <WorldCompanion name={npc.name} size={36} />
                <span>{npc.name}</span>
              </button>)}
            </div>}
            {insideTavern && <button className={styles.door} type="button" disabled={unavailable || hasDraft}
              onClick={() => travel("Harbor Docks", false)}>Back to Harbor Docks</button>}
          </section>
        ) : <nav aria-label={atlas ? "Regions of Eldoria" : "Nearby destinations"} className={styles.chart}
          data-art={atlas ? "atlas" : area} onKeyDown={event => navigateButtons(event)} aria-describedby={tip}>
          <Artwork area={area} atlas={atlas} id={id} />
          <svg className={styles.overlay} viewBox="0 0 720 480" aria-hidden="true" focusable="false">
            {points.map(p => (
              <g key={p.id}>
                {(atlas || area !== "harbor") && current !== p &&
                  <path d={road(current, p).path} stroke="#ffe0a1" strokeWidth="3" strokeDasharray="2 10" opacity=".8" fill="none" />}
                <path d={`M${p.x} ${p.y} L${p.lx} ${p.ly}`} stroke="#ffe6ac" strokeWidth="2" opacity=".8" />
                <circle cx={p.x} cy={p.y} r="10" fill="#10293a" stroke="#ffe4a4" strokeWidth="3" />
                <path transform={`translate(${p.x} ${p.y})`} fill="#ffdb8a" d="M0-8 2-2 7 0 2 2 0 8-2 2-7 0-2-2Z" />
              </g>
            ))}
            <path ref={trail} fill="none" stroke="#fff0b1" strokeWidth="6" strokeLinecap="round" strokeDasharray="1 12" />
            <g transform={`translate(${current.x} ${current.y})`}>
              <ellipse rx="32" ry="9" stroke="#fff6bd" strokeWidth="3" fill="#75e4ca" fillOpacity=".48" />
              <g ref={traveler}>
                <g transform={`translate(${paired ? -23 : 0} 0) scale(${atlas ? .84 : 1.17})`}>
                  <HarborFigure look={look} ancestry={ancestry} />
                </g>
              </g>
              {paired && <g transform={`translate(${together ? 18 : 34} -1) scale(${atlas ? "-.8 .8" : "-1 1"})`}>
                <HarborFigure companion={companion} look={companionLook(companion)} />
              </g>}
              {paired && together && !atlas && <path className={styles.heart} d="M0-90Q-21-106-10-111Q-4-114 0-108Q5-114 10-111Q21-106 0-90" fill="#ff8eab" stroke="#fff0ce" strokeWidth="2" />}
            </g>
          </svg>
          {points.map(p => {
            const here = p.id === current.id
            const action = pinAction(p, false)
            return (
              <button key={p.id} type="button" data-stop={p.id}
                className={styles.pin}
                style={{ left: p.lx / 7.2 + "%", top: p.ly / 4.8 + "%" }}
                aria-current={here ? "location" : undefined}
                aria-disabled={action === "disabled"}
                aria-label={action === "enter" ? `${p.label}, return to ${confirmedRoom?.name ?? p.label}` :
                  here ? `${p.label}, you are here${atlas ? ", open local map" : ""}` :
                  !atlas && p.id === "tavern" ? "Tavern, enter the Lantern & Lark" : `Travel to ${p.label}`}
                aria-describedby={tip}
                onClick={() => pick(p, false)}>
                {!here && <i aria-hidden style={{
                  left: `calc(50% + ${(p.x - p.lx) / 7.2}cqw)`,
                  top: `calc(50% + ${(p.y - p.ly) / 7.2}cqw)`,
                }} />}
                <span>{here && <MapPin size={13} aria-hidden />}{p.label}</span>
              </button>
            )
          })}
        </nav>}
      </div>
      <footer className={styles.caption}>
        <span className={styles.traveler}>{hero}</span>
        {item && <span className={styles.reward} key={item} title={item}><WorldItem name={item} size={30} />{item}</span>}
        {companion && !contacts.some(npc => npc.name === companion) && <button type="button" disabled={unavailable || hasDraft} onClick={() => speak(companion, false)}
          aria-label={`Write to ${companion}`}><MessageCircle size={15} aria-hidden />{companion}</button>}
      </footer>
      <p id={tip} className={styles.hint} role="status">
        {walking ? "Arriving…" : busy ? "Waiting for the story…" : hasDraft ? "Send or clear your draft to travel."
          : blocked ? "Travel is paused."
          : room ? "Type “Write to” and a name, or open the local map."
          : "Tap a destination or type “Travel to” and its name. Story travel can use a turn."}
      </p>
      </div>
    </section>
  )
}
