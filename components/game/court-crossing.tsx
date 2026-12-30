"use client"

import { placeLabel } from "@/lib/game/place-label"
import { crossings, dilemma, type Crossing } from "@/lib/game/court-crossing"
import styles from "./court-crossing.module.css"

function HarborChart({ route, spent }: Crossing) {
  const stairs = route?.id === "stairs"
  return (
    <figure className={styles.chart}>
      <svg
        viewBox="0 0 320 100"
        aria-hidden="true"
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path fill="#223a4b" d="M0 78Q54 62 108 77T214 76T320 73V100H0Z" />
        <g stroke="#83bfc4" opacity=".55">
          <path d="M3 84q21-5 46 0m61-1h36m35 6q35-6 69 0m25-4h38M31 94h45m74 1h29M267 95h20" />
          <path d="M90 12v6m-3-3h6m105 9v6m-3-3h6m48-17v5m-2-2h4M66 40h1m150-27h1M116 34h1" />
        </g>
        <g stroke="#f3cd92" fill="#1a2535" strokeWidth="1.5">
          <path d="M139 72V33l21-24 21 24v39zM133 33h54l-27-24zM156 71V60h8v11M160 9V3" />
          <circle cx="160" cy="45" r="9" />
          <path d="M160 39v6l4 2" />
        </g>
        <g opacity={route && !stairs ? 0.27 : 1} stroke="#ffcd82" strokeWidth="1.8">
          <path d="M10 44l29-17 29 17H10zm6 20h47m-42-17v14m11-14v14m14-14v14m11-14v14" />
          <path
            className={stairs ? styles.lit : ""}
            strokeDasharray={route ? undefined : "3 4"}
            d="M38 68h35v6h12v6h12v6h11v-6h12v-5h11v-5h12"
          />
          {stairs && spent && <path fill="#ffcd82" d="M36 63V52a3 3 0 0 1 6 0v11z" />}
        </g>
        <g opacity={stairs ? 0.27 : 1} stroke="#94ebdc" strokeWidth="1.8">
          <path d="M290 73V49m-4 14-9-8m13 4 9-9m-24 14a11 11 0 0 1-4-21 17 17 0 0 1 33-2 12 12 0 0 1 0 23m-40 10h48" />
          <path
            className={route && !stairs ? styles.lit : ""}
            strokeDasharray={route ? undefined : "3 4"}
            d="M178 70Q219 92 279 74"
          />
          <path fill="#193947" d="M206 68h37l-6 7h-24zM223 65V38l15 27z" />
          {!stairs && spent && <circle cx="275" cy="65" r="4" fill="#ffd27a" />}
        </g>
      </svg>
      <figcaption>
        {route ? placeLabel(spent ? route.after : route.landmark) : "Tide stairs · Quay clock · Night ferry"}
      </figcaption>
    </figure>
  )
}

export function CourtCrossing({
  scene,
  blocked,
  draft,
}: {
  scene: Crossing
  blocked: boolean
  draft: (text: string) => void
}) {
  const { route, spent } = scene
  return (
    <section className={styles.scene} aria-label="The borrowed hour">
      <h3>The borrowed hour</h3>
      <HarborChart {...scene} />
      {route ? (
        <>
          <p>{route.outcome}</p>
          <strong className={styles.item}>
            {route.item} · {spent ? "Spent" : "In hand"}
          </strong>
          {spent ? (
            <p>{route.ending}</p>
          ) : (
            <button type="button" data-reply={route.use} disabled={blocked} onClick={() => draft(route.spend)}>
              <strong>{route.use}</strong>
              {route.effect}
            </button>
          )}
        </>
      ) : (
        <>
          <p>
            {scene.lead} {dilemma}
          </p>
          {crossings.map((option) => (
            <button
              type="button"
              key={option.id}
              data-reply={option.title}
              disabled={blocked}
              onClick={() => draft(option.draft)}
            >
              <strong>{option.title}</strong>
              {option.stake}
              <span>Earn the {option.item}</span>
            </button>
          ))}
        </>
      )}
      {!spent && (
        <small>
          Preview a draft, then send it unchanged to{" "}
          {route ? "spend this item" : "lock in one route"} when the narrator answers. Edited
          actions stay free-form.
        </small>
      )}
    </section>
  )
}
