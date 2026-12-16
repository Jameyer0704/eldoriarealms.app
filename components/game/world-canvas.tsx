"use client"

import { memo, useId, useLayoutEffect, useRef, useState } from "react"
import Image from "next/image"
import { Compass, MapPin, MessageCircle } from "lucide-react"
import { HarborFigure } from "../character/harbor-figure"
import { HarborLandscape, harborRoutes } from "./harbor-landscape"
import { WorldBackdrop } from "./world-backdrop"
import { companionLook, WorldItem } from "./world-props"
import { localChart, localMapPaintings, regionPaintings, spriteShift, worldPoints, type MapArea, type MapPoint } from "@/lib/game/world-canvas"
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
  travel: (target: string) => void
  speak: (name: string) => void
}

export function WorldCanvas({ area, id, hero, location, look, ancestry, companion, together, item,
  busy, blocked, hasDraft, travel, speak }: Props) {
  const tip = useId()
  const [wide, setWide] = useState(false)
  const [inspected, setInspected] = useState<{ area: MapArea; id: string } | null>(null)
  const [last, setLast] = useState({ area, id })
  const crossing = last.area !== area
  const atlas = wide || crossing
  const displayArea = !atlas && inspected ? inspected.area : area
  const exploring = !atlas && displayArea !== area
  const local = localChart(displayArea)
  const points = atlas ? worldPoints : local.points
  const current = find(points, atlas ? area : exploring ? displayArea : id)
  const selected = !atlas && inspected ? local.points.find(point => point.id === inspected.id) : undefined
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
      setInspected(null)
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
  const paired = !!companion && !walking && !exploring
  const insideTavern = !atlas && !exploring && !walking && area === "harbor" && id === "tavern"
  return (
    <section className={styles.stage} aria-label="Explore Eldoria">
      <div className={styles.terrain}>
      <header className={styles.heading}>
        <div aria-live="polite" aria-atomic="true">
          <small>{atlas ? "Eldoria" : displayArea === "harbor" ? "Tideglass Harbor" : find(worldPoints, displayArea).label}</small>
          <strong>{selected ? `Preview: ${selected.label}` : placeLabel(location)}</strong>
        </div>
        <button type="button" disabled={walking} aria-pressed={atlas} onClick={() => { setInspected(null); setWide(!wide) }}>
          <Compass size={18} aria-hidden />{atlas ? "Local map" : "All regions"}
        </button>
      </header>
      <div className={styles.bounds}>
        {insideTavern ? (
          <section className={`${styles.chart} ${styles.interior}`} aria-label="Inside the Lantern & Lark">
            <WorldBackdrop place="tavern" />
            <svg className={styles.overlay} viewBox="0 0 720 480" aria-hidden="true">
              <g transform="translate(321 368) scale(1.65)">
                <HarborFigure look={look} ancestry={ancestry} />
              </g>
            </svg>
            <button className={styles.door} type="button" disabled={blocked || busy}
              onClick={() => travel("Harbor Docks")}>Back to Harbor Docks</button>
          </section>
        ) : <nav aria-label={atlas ? "Regions of Eldoria" : "Nearby destinations"} className={styles.chart}
          data-art={atlas ? "atlas" : displayArea} data-inspecting={!!selected} aria-describedby={tip}>
          <Artwork area={displayArea} atlas={atlas} id={selected?.id ?? id} />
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
            {!exploring && <g transform={`translate(${current.x} ${current.y})`}>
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
            </g>}
          </svg>
          {points.map(p => {
            const here = !exploring && p.id === current.id
            const locked = walking || (here && !atlas) || (!atlas && !exploring && p.id === "tavern" && (blocked || busy))
            const inspecting = !here && p.id === selected?.id
            return (
              <button key={p.id} type="button" data-stop={p.id}
                className={styles.pin}
                style={{ left: p.lx / 7.2 + "%", top: p.ly / 4.8 + "%" }}
                aria-current={here ? "location" : undefined}
                aria-pressed={!here && !atlas ? inspecting : undefined}
                aria-disabled={locked}
                aria-label={here ? `${p.label}, you are here${atlas ? ", open local map" : ""}` :
                  !atlas && p.id === "tavern" && !exploring ? "Enter the Lantern & Lark" : `Open ${p.label} on the map`}
                aria-describedby={tip}
                onClick={() => {
                  if (locked) return
                  if (!atlas && !exploring && p.id === "tavern") {
                    if (!blocked && !busy) travel(p.name)
                    return
                  }
                  if (atlas) {
                    // Opening a painted region never submits or waits for a turn.
                    setInspected(here ? null : { area: p.id as MapArea, id: p.id === "harbor" ? "quay" : p.id })
                    setWide(false)
                  } else {
                    setInspected({ area: displayArea, id: p.id })
                  }
                }}>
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
      {selected ? (
        <footer className={styles.destination}>
          <button type="button" onClick={() => setInspected(null)}>Back to hero</button>
          <button type="button" disabled={blocked || busy || walking} onClick={() => travel(selected.name)}>
            {busy ? "Travel in progress…" : "Travel here"}
          </button>
        </footer>
      ) : <footer className={styles.caption}>
        <span className={styles.traveler}>{hero}</span>
        {item && <span className={styles.reward} key={item} title={item}><WorldItem name={item} size={30} />{item}</span>}
        {companion && <button type="button" disabled={blocked} onClick={() => speak(companion)}
          aria-label={`Write to ${companion}`}><MessageCircle size={15} aria-hidden />{companion}</button>}
      </footer>}
      <p id={tip} className={styles.hint} role="status">
        {walking ? "Arriving…" : busy ? "Waiting for the story…" : hasDraft ? "Send or clear your draft to travel."
          : blocked ? "Travel is paused. You can still browse the map."
          : selected ? `Preview only · your hero is at ${placeLabel(location)}.`
          : "Tap a place to open it, or type a move."}
      </p>
      </div>
    </section>
  )
}
