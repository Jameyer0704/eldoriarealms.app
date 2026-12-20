"use client"

import { useId, useState } from "react"
import type { FinchVisit } from "@/lib/game/finch-visit"
import styles from "./glass-finch.module.css"

function Harbor({ place, revealed }: { place: FinchVisit["place"]; revealed: boolean }) {
  const loft = place === "loft"
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 280 92"
      className={styles.harbor}
      fill="none"
      strokeLinejoin="round"
      strokeLinecap="round"
      stroke="#90d6cf"
    >
      <rect width="280" height="92" rx="8" fill={loft ? "#243746" : "#122b3c"} stroke="none" />
      <circle cx="204" cy="30" r="17" fill="#ffdda0" stroke="none" />
      <path
        d="M0 43l34-21 10 5 12-3 37 23 20-10 26 9 33-12 14 6 14-3 13 5 38-19 29 14v55H0Z"
        fill="#214859"
        stroke="none"
      />
      <path d="M0 50h280v42H0Z" fill="#16404d" stroke="none" />
      <path
        d="M0 50h280M15 59h11m12 0h45m-27 8h45m-27 14h23m19-6h20m9-13h8m-33-6h28m95 13h34m-46 12h17"
        opacity=".54"
      />
      <path d="M183 54h42m-34 4h26m-37 5h51m-34 4h20m-30 6h37m-27 6h14" stroke="#ffdfaa" />
      {place === "pier" && (
        <>
          <path d="M0 71h280v21H0" fill="#493d39" stroke="#e7bc88" />
          {[22, 69, 116, 163, 210, 257].map((x) => (
            <path key={x} d={`M${x - 4} 74v-17q4-4 8 0v17z`} fill="#624a3d" stroke="#ecba7f" />
          ))}
          {!revealed && <path d="M93 84q0-27 46-27t46 27z" fill="#b48353" stroke="#ffe2a8" />}
          {revealed && (
            <g className={styles.appear} stroke="#ffdc97">
              {[22, 69, 116, 163, 210, 257].map((x) => (
                <circle key={x} cx={x} cy="82" r="6" fill="#d79a54" />
              ))}
              <path
                d="M119 56q19-12 38 0l-5 10h-28zM119 60l-9-5-5-8 8 1 2 5 2-6 3 5-5 5M156 60l9-5 5-8-8 1-2 5-2-6-3 5 5 5M130 63l-11 5m17-4-7 5m18-6 11 5m-16-4 7 5"
                fill="#d86e50"
              />
              <path d="M166 53q10-18 19-2t24 2" stroke="#86bff8" strokeWidth="3" />
            </g>
          )}
        </>
      )}
      {loft && (
        <>
          <path d="M0 7h280M0 85h280M66 0v92m148 0V0" stroke="#bc9463" strokeWidth="6" />
          <rect
            x="25"
            y="14"
            width="230"
            height="64"
            rx="3"
            fill="#f4edd4"
            fillOpacity=".88"
            stroke="#fddfa2"
          />
          <g stroke="#75412c" strokeWidth="1.5">
            {revealed && (
              <g className={styles.appear}>
                {[0, 1, 2, 3, 4, 5].map((i) => (
                  <g key={i} transform={`translate(${47 + i * 31} 46) rotate(${i * 28})`}>
                    <circle r="12" fill="#b26948" />
                    <path d="M-8-4q7-6 16 1M-8 2q6-7 16 0M-5 7q5-6 11 0" stroke="#ffdf94" />
                  </g>
                ))}
              </g>
            )}
            <circle cx="233" cy="46" r="12" strokeDasharray="3 3" />
          </g>
        </>
      )}
      {place === "reef" && (
        <>
          <path d="M0 73l22-17 21 4 11-9 17 9 32 22H0Z" fill="#102839" />
          <path d="M37 56l2-26h11l3 26zM35 30h19l-9-10z" fill="#ffe3a3" stroke="#edc98b" />
          <path d="M45 32L279 3v31Z" fill="#ffe197" fillOpacity=".23" stroke="none" />
          {revealed && (
            <g className={styles.appear} stroke="#ffe5af">
              <path d="M46 33l194-18m-194 18 224-7M46 33l157 9M46 33l180 22" opacity=".6" />
              <path d="M46 33l201 12" strokeWidth="2" />
              <circle cx="247" cy="45" r="5" fill="#ffbc7d" />
            </g>
          )}
        </>
      )}
      {place === "roost" && (
        <>
          <path d="M0 0h100Q39 19 24 45L15 76H0Z" fill="#0a2029" stroke="none" />
          <path d="M14 46Q37 8 114 22M54 17l20 24" stroke="#619d8e" strokeWidth="3" />
          {[revealed ? 52 : 138, 234].map((x) => (
            <g transform={`translate(${x} 64)`} key={x} stroke="#f4d699">
              <path d="M-19 0l8 8h22l8-8zM-1-2v-21l-12 21z" fill="#153146" />
            </g>
          ))}
          {revealed && (
            <path
              className={styles.appear}
              d="M97 14q8 7 0 14m6-19q13 12 0 24m17 6q8 7 0 14m6-19q13 12 0 24"
              strokeWidth="2"
              stroke="#ffd79d"
            />
          )}
        </>
      )}
    </svg>
  )
}

export function ReturnVisit({
  visit,
  blocked,
  draft,
  onReturn,
}: {
  visit: FinchVisit
  blocked: boolean
  draft: (text: string) => void
  onReturn: () => void
}) {
  const [revealed, show] = useState(false)
  const id = useId()
  return (
    <section aria-label="Return visit" className={styles.visit}>
      <small>Return visit · {visit.time}</small>
      <Harbor place={visit.place} revealed={revealed} />
      <p>{visit.scene}</p>
      <button
        type="button"
        data-reply={revealed ? "Close scene" : visit.action}
        aria-expanded={revealed}
        aria-controls={id}
        onClick={() => show(!revealed)}
      >
        <strong>{revealed ? "Close scene" : visit.action}</strong>
        {!revealed && <small>Read here · No turn spent</small>}
      </button>
      <div id={id} hidden={!revealed}>
        <p>{visit.reveal}</p>
        <blockquote>
          “{visit.line}” <cite>— {visit.speaker}</cite>
        </blockquote>
        <button type="button" disabled={blocked} data-reply="Preview a story turn" onClick={() => draft(visit.question)}>
          <strong>Preview a story turn</strong>
          {visit.question}
          <small>
            {blocked
              ? "Finish your turn or clear the current draft first."
              : "Edit or send in the story."}
          </small>
        </button>
      </div>
      <button type="button" data-reply="" onClick={onReturn}>
        Back to story
      </button>
    </section>
  )
}
