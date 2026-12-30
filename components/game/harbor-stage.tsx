"use client"

import { navigateButtons } from "./command-form"
import { useLayoutEffect, useRef } from "react"
import { ChevronRight, MessageCircle } from "lucide-react"
import { HarborSprite } from "../character/harbor-sprite"
import { HarborLandscape, harborRoutes } from "./harbor-landscape"
import styles from "./harbor-stage.module.css"

type Speaker = "ysra" | "orren" | "mara"
type Point = { x: number; y: number }

const quay = { name: "Harbor Docks", x: 130, y: 294 }
const itinerary = [
  quay,
  { name: "Tide Observatory", x: 374, y: 126 },
  { name: "Moon Garden", x: 590, y: 273 },
  quay,
]
const names = { ysra: "Ysra", orren: "Orren", mara: "Mara" }

function speakers(step: number, ferry?: boolean): (Point & { actor: Speaker })[] {
  if (step === 0) {
    return [
      { actor: "ysra", x: 67, y: 315 },
      { actor: "orren", x: 231, y: 295 },
    ]
  }
  if (step === 1) return [{ actor: "orren", x: 469, y: 144 }]
  if (step === 2) return [{ actor: ferry ? "ysra" : "orren", x: 485, y: 284 }]
  return [{ actor: "mara", x: 224, y: 292 }]
}

function position({ x, y }: Point) {
  return { left: `${(x / 720) * 100}%`, top: `${(y / 420) * 100}%` }
}

// Translate a full-size transparent layer so scaling the chart mid-walk never
// sends the character off the actual illustrated path.
function translate({ x, y }: Point) {
  return `translate(${(x / 720) * 100}%, ${(y / 420) * 100}%)`
}

export function HarborStage({
  step,
  ferry,
  look,
  ancestry,
  hero,
  pending,
  onMeet,
  onDestination,
  onTavern,
}: {
  step: number
  ferry?: boolean
  look?: string
  ancestry?: string
  hero: string
  pending: boolean
  onMeet: (npc: Speaker) => void
  onDestination: () => void
  onTavern?: () => void
}) {
  const current = itinerary[step] ?? quay
  const next = itinerary[step + 1]
  const previous = useRef(step)
  const traveler = useRef<HTMLDivElement>(null)
  const incoming = useRef<SVGPathElement>(null)

  useLayoutEffect(() => {
    const from = previous.current
    previous.current = step
    const path = incoming.current
    const layer = traveler.current
    // Reopening a save or catching up to another device is not a new journey.
    if (step !== from + 1 || !path || !layer?.animate || !path.getTotalLength) return
    const motion = window.matchMedia?.("(prefers-reduced-motion: no-preference)")
    if (!motion?.matches) return
    const length = path.getTotalLength()
    const strides = Math.max(4, Math.round(length / 44))
    const frames = Array.from({ length: strides * 4 + 1 }, (_, index) => {
      const at = path.getPointAtLength((length * index) / (strides * 4))
      const lift = index % 4 === 2 ? -2 : 0
      return { transform: `${translate(at)} translateY(${lift}px)` }
    })
    const walk = layer.animate(frames, { duration: strides * 130, easing: "ease-in-out" })
    const stop = () => walk.cancel()
    motion.addEventListener?.("change", stop)
    return () => {
      motion.removeEventListener?.("change", stop)
      stop()
    }
  }, [step])

  return (
    <figure className={styles.stage} aria-label="Harbor map" onKeyDown={event => navigateButtons(event)}>
      <div className={styles.chart}>
        <div className={styles.landscape} aria-hidden="true">
          <HarborLandscape step={step} ferry={ferry} />
        </div>
        <svg
          className={styles.trail}
          viewBox="0 0 720 420"
          fill="none"
          strokeLinecap="round"
          aria-hidden="true"
        >
          {step > 0 && step <= 3 && <path ref={incoming} d={harborRoutes[step - 1]} />}
          {next && (
            <g key={step} className={styles.guide} strokeDasharray="1 23">
              <path d={harborRoutes[step]} stroke="#15465a" strokeWidth="10" />
              <path d={harborRoutes[step]} stroke="#cdfcee" strokeWidth="5" />
            </g>
          )}
        </svg>
        <div
          ref={traveler}
          className={styles.traveler}
          style={{ transform: translate(current) }}
          aria-hidden="true"
        >
          <div className={styles.hero} data-traveler={look ?? "default"} data-ancestry={ancestry}>
            <HarborSprite actor="hero" look={look} ancestry={ancestry} size={54} />
          </div>
        </div>
        {speakers(step, ferry).map(({ actor, x, y }) => (
          <button
            key={actor}
            className={styles.speaker}
            style={position({ x, y })}
            aria-label={`Talk to ${names[actor]}`}
            type="button"
            disabled={pending}
            onClick={() => onMeet(actor)}
          >
            <HarborSprite actor={actor} size={48} />
            <span>
              <MessageCircle size={12} aria-hidden />
              {names[actor]}
            </span>
          </button>
        ))}
        {onTavern && (
          <button className={styles.tavern} type="button" disabled={pending}
            aria-label="Visit the bar, The Lantern & Lark" onClick={onTavern}>
            <span>Bar <ChevronRight size={14} aria-hidden /></span>
          </button>
        )}
        {next && (
          <button
            className={styles.destination}
            data-edge={step !== 0}
            style={position(next)}
            aria-label={`Travel to ${next.name}`}
            disabled={pending}
            type="button"
            onClick={onDestination}
          >
            <span>
              {next.name}
              <ChevronRight size={14} aria-hidden />
            </span>
          </button>
        )}
      </div>
      <figcaption>
        <span>{hero}</span>
        <strong aria-current="location">{current.name}</strong>
      </figcaption>
    </figure>
  )
}
