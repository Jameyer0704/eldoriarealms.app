"use client"

import { useId, useState } from "react"
import { tidePlaces } from "@/lib/game/tideglass"
import styles from "./tideglass.module.css"

const landmarks = [
  "A ferry crosses the drowned district at dusk. At low tide, the quay becomes a public court.",
  "A brass lens above the tide line can recover writing washed out of the register.",
  "The pear trees flower only at midnight. Both witnesses come here when the bells fall silent.",
]

export function TideMap({
  step,
  outcome,
  quayHint,
}: {
  step: number
  outcome?: string
  quayHint?: string
}) {
  const current = tidePlaces.indexOf(tidePlaces[step])
  const notes =
    step < 5
      ? landmarks
      : [
          quayHint ??
            (outcome === "break"
              ? "Lantern keepers guide the ferry through the fog."
              : outcome === "sing"
                ? "Two voices call the ferry through the winter snow."
                : outcome === "pay"
                  ? "The thirteenth line awaits another name."
                  : "The memory toll comes due at ebb tide."),
          "The flooded stairs lead to the drowned bell. Neris has kept its watch for years.",
          "The trees hold a melody after the singer forgets it. Listen for a second voice.",
        ]
  const [inspect, setInspect] = useState<number | null>(null)
  const id = useId().replace(/:/g, "")
  return (
    <section aria-label="Map of Llerivalen" className={styles.map}>
      <svg viewBox="0 0 600 208" aria-hidden="true" className="w-full">
        <defs>
          <linearGradient id={id + "sky"} x2="0" y2="1">
            <stop stopColor={step === 4 ? "#563653" : "#101b39"} />
            <stop offset="0.68" stopColor={step === 4 ? "#ffbc83" : "#735278"} />
            <stop offset="1" stopColor="#ffc383" />
          </linearGradient>
          <linearGradient id={id + "bay"} x2="0" y2="1">
            <stop stopColor="#285369" />
            <stop offset="1" stopColor="#0b1b29" />
          </linearGradient>
          <radialGradient id={id + "halo"}>
            <stop stopColor="#ffd994" stopOpacity=".9" />
            <stop offset="1" stopColor="#f6b57c" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="600" height="150" fill={`url(#${id}sky)`} />
        <circle cx="400" cy="60" r="59" fill={`url(#${id}halo)`} opacity=".45" />
        <circle cx="400" cy="60" r="27" fill="#ffdfac" />
        {Array.from({ length: 42 }, (_, i) => (
          <circle
            key={i}
            r={i % 4 ? 0.9 : 1.6}
            fill="#ffe9cd"
            cx={(i * 137) % 598}
            cy={9 + ((i * i * 13) % 93)}
          />
        ))}
        <path
          d="M0 91L69 43 102 90 154 69 199 105 261 30 347 86 378 70 435 112 509 59 538 85 600 48V150H0Z"
          fill="#342f50"
          opacity=".74"
        />
        <path
          d="M0 114Q80 71 168 113L215 83 253 100 303 84 410 118 475 87 510 99 600 80V155H0Z"
          fill="#172d42"
        />
        <rect y="143" width="600" height="65" fill={`url(#${id}bay)`} />
        <g className={styles.water} strokeLinecap="round">
          {Array.from({ length: 56 }, (_, i) => (
            <path
              key={i}
              d={`M${(i * 89) % 600} ${147 + ((i * 13) % 61)}h${6 + (i % 21)}`}
              stroke="#81b8c4"
              opacity=".34"
            />
          ))}
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M${382 + ((i * 11) % 18)} ${147 + i * 5}h${34 - i * 2}`}
              stroke="#ffd79e"
              opacity=".53"
              strokeWidth="2"
            />
          ))}
        </g>
        <path
          fill="#101a2d"
          d="M0 132H144V140H0ZM31 136H37V161H31ZM129 136H135V154H129ZM0 108L34 86 71 107H62V135H0ZM68 136L91 121H141L130 136ZM102 119V63L69 119ZM109 118V74L140 118Z"
        />
        <path fill="#ffe3a1" d="M18 111h7v12h-7zm17 0h7v12h-7zm12 0h6v12h-6z" />
        <path
          d="M244 143L257 125H269V83H260L269 76A32 32 0 0 1 333 76L341 83H332V125H342L359 143Z"
          fill="#0c1729"
          stroke="#b69684"
        />
        <path
          d="M269 76H333M266 87H336M269 120H332M286 76Q286 43 301 44Q316 43 316 76M301 45V28"
          fill="none"
          stroke="#d3a578"
          strokeWidth="2"
        />
        <path d="M301 28l21 4-21 6" fill="#e7a67a" />
        {[280, 300, 320].map((x) => (
          <path key={x} d={`M${x - 4} 112v-12q4-10 8 0v12Z`} fill="#ffda94" />
        ))}
        <path d="M437 143Q478 110 600 125V151L513 147Z" fill="#0b1b29" />
        <path
          d="M483 135V96A28 28 0 0 1 539 96V135M475 98H547"
          stroke="#131a2e"
          strokeWidth="9"
          fill="none"
        />
        <path d="M483 135V96A28 28 0 0 1 539 96V135" stroke="#d39988" strokeWidth="2" fill="none" />
        {[460, 477, 541, 566, 587].map((x, i) => (
          <g key={x} transform={`translate(${x} ${115 - (i % 2) * 19})`}>
            <path d="M0 35V-14M0 3L-12 -8M0 -4L13 -19" stroke="#111d2f" strokeWidth="5" />
            <path
              d="M-18 -5Q-33 -28 -12 -33Q6 -57 15 -33Q32 -29 18 -10Q4 -3 -18 -5Z"
              fill={i % 2 ? "#724061" : "#4a3356"}
            />
            <path
              d="M-18 -24Q-12 -35 -5 -31Q2 -46 13 -32"
              stroke="#efa6ad"
              strokeWidth="4"
              fill="none"
            />
          </g>
        ))}
        {step >= 5 && (
          <g className={styles.signal} fill="#ffdda2">
            {outcome === "sing" ? (
              Array.from({ length: 38 }, (_, i) => (
                <circle key={i} cx={(i * 137) % 596} cy={(i * 59) % 144} r="2" fill="#e3f7ff" />
              ))
            ) : outcome === "break" ? (
              Array.from({ length: 12 }, (_, i) => (
                <g key={i} transform={`translate(${149 + i * 11} ${137 - 9 * Math.sin(i / 3)})`}>
                  <circle r="11" fill={`url(#${id}halo)`} />
                  <rect x="-2" y="-3" width="4" height="6" />
                </g>
              ))
            ) : (
              <path d="M288 186q6-3 6-12a7 7 0 0 1 14 0q0 9 6 12zm10 2a3 3 0 0 0 6 0" />
            )}
          </g>
        )}
        {[100, 300, 510].map((x, i) => (
          <g key={x} transform={`translate(${x} 157)`}>
            {i === current && <circle className={styles.glow} r="37" fill={`url(#${id}halo)`} />}
            <path
              d="M0 -11L9 0 0 11 -9 0Z"
              stroke="#fdd69c"
              strokeWidth="2"
              fill={i === current ? "#fff2c9" : "#162536"}
            />
          </g>
        ))}
        <path
          className={styles.route}
          d="M111 157Q192 203 289 157M311 157Q401 193 499 157"
          stroke="#ffd298"
          strokeWidth="2"
          strokeDasharray="4 6"
          fill="none"
        />
      </svg>
      <div className="grid grid-cols-3">
        {notes.map((note, i) => (
          <button
            type="button"
            key={note}
            aria-expanded={inspect === i}
            aria-current={current === i ? "location" : undefined}
            className={styles.landmark}
            onClick={() => setInspect(inspect === i ? null : i)}
          >
            {tidePlaces[i]}
            <span>
              {i === 0 && quayHint
                ? "Here · Clue"
                : current === i
                  ? "Here"
                  : i <= step
                    ? "Visited"
                    : "Explore"}
            </span>
          </button>
        ))}
      </div>
      {inspect !== null && (
        <p className="p-4 text-sm" aria-live="polite">
          {notes[inspect]}
        </p>
      )}
    </section>
  )
}
