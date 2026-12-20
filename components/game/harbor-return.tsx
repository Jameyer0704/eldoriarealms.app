"use client"

import type { harborConsequence } from "@/lib/game/harbor-consequence"
import styles from "./harbor-return.module.css"

function keepsake(place: string) {
  switch (place) {
    case "The lowest tide stair":
      return {
        detail: "Six tiny boats are carved into the oar. The last is still rough under your thumb.",
        drawing: (
          <>
            <path d="M14 61h21v9h15v9h13v10H32Z" fill="#426478" stroke="#8fbeba" />
            <path d="M18 49h21V28q7-10 14 0v6M50 34h6l4 6-2 12H48l-2-12Z" />
            <path d="M48 39h10l-2 10h-6Z" fill="#ffca68" className={styles.light} />
            <g className={styles.drift}>
              <path d="M47 64q23 5 55-5l-10 15H58Z" fill="#378a94" />
              <path d="m68 52 23 28 8 4-3-8Z" fill="#f4bd6e" />
            </g>
            <path d="M45 83h39m-24 5h26m-22 5h10" stroke="#78bcbe" />
          </>
        ),
      }
    case "The nameless berth":
      return {
        detail: "Where a name once stood, the clerk has drawn a single chalk wave.",
        drawing: (
          <>
            <path d="M58 17v13m-9 9 9-9 9 9" />
            <path d="M46 40h24l-4 21H50Z" fill="#e9f8ed" className={styles.light} />
            <path d="M58 40v21M44 39h28m-24 23h20" stroke="#886533" />
            <g transform="rotate(-7 60 78)">
              <rect x="32" y="67" width="53" height="24" rx="2" fill="#1b434c" />
              <path d="M42 80c8-12 17 11 28-4" stroke="#f5fff6" strokeWidth="2" />
            </g>
            <path d="M81 63h8m-6 5h5m-2 4h6" stroke="#e9f8ed" />
          </>
        ),
      }
    case "The far mirror":
      return {
        detail: "A chip in the silvering puts a star in each finch’s eye.",
        drawing: (
          <>
            <ellipse cx="59" cy="55" rx="31" ry="38" fill="#21576b" />
            <ellipse cx="59" cy="55" rx="27" ry="34" stroke="#77b7b9" />
            <path d="m47 90-6 6h36l-6-6" fill="#8d6342" />
            {[false, true].map((reflected) => (
              <g
                key={String(reflected)}
                transform={reflected ? "translate(118 0) scale(-1 1)" : undefined}
              >
                <path
                  d="M36 72l2-18 9-11 10 6-5 4q5 11-11 12Z"
                  fill={reflected ? "#173247" : "#70bdb2"}
                />
                <path d="m49 60-14-4-3-21 9 6Z" fill={reflected ? "#28596a" : "#3d929b"} />
                <path d="M48 46v6m-3-3h6" stroke="#ffecb1" className={styles.light} />
              </g>
            ))}
          </>
        ),
      }
    default:
      return {
        detail: "A blue wave runs around each cup. The crests meet when the rims touch.",
        drawing: (
          <>
            <path d="M20 75h78M33 82h52M45 88h28" stroke="#6a9fa2" />
            {[false, true].map((reflected) => (
              <g
                key={String(reflected)}
                transform={reflected ? "translate(118 0) scale(-1 1)" : undefined}
              >
                <path d="M32 57Q15 54 24 66l11 2" />
                <path d="M29 53q6 35 22 16l8-16Z" fill="#f7ddb1" />
                <path d="M31 60q6-6 12 0t13 0" stroke="#227486" strokeWidth="3" />
                <path d="M42 46q9-7 1-13t1-12" stroke="#a0d4d7" className={styles.steam} />
              </g>
            ))}
          </>
        ),
      }
  }
}

export function HarborReturn({
  scene,
  blocked,
  draft,
}: {
  scene: ReturnType<typeof harborConsequence>
  blocked: boolean
  draft: (text: string) => void
}) {
  const { detail, drawing } = keepsake(scene.place)
  return (
    <section className={styles.return} aria-label="Harbor homecoming">
      <header>
        <svg
          viewBox="0 0 118 112"
          aria-hidden="true"
          fill="none"
          stroke="#edc486"
          strokeWidth="1.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <circle cx="59" cy="56" r="51" fill="#081929" stroke="#7aaeb1" />
          <circle cx="59" cy="56" r="47" strokeDasharray="1 6.38" opacity=".6" />
          <path d="M59 1l4 5-4 5-4-5ZM59 101l4 5-4 5-4-5ZM3 56h11m90 0h11" fill="#f4bd6e" />
          {drawing}
        </svg>
        <h3>{scene.place}</h3>
      </header>
      <p>{scene.change}</p>
      <p className={styles.detail}>{detail}</p>
      <button type="button" disabled={blocked} data-reply={scene.invitation} onClick={() => draft(scene.prompt)}>
        <span>Preview</span>
        {scene.invitation}
      </button>
      {blocked && <small>Finish the current turn or clear your draft to preview this reply.</small>}
    </section>
  )
}
