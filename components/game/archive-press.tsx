"use client"

import { useId } from "react"
import { Bell, Lamp, Moon, Undo2 } from "lucide-react"
import { toggleSeal } from "@/lib/game/tide-command"
import { navigateButtons } from "./command-form"
import { seals, describeOrder, type Seal } from "@/lib/game/salt-archive"
import type { TideOption } from "@/lib/game/tideglass"
import styles from "./tideglass.module.css"

export function ArchiveMap({ hall }: { hall: boolean }) {
  const id = useId().replace(/:/g, "")
  return (
    <section className={styles.map} aria-label="Passage under the pier">
      <svg viewBox="0 0 600 202" className="w-full" aria-hidden>
        <defs>
          <radialGradient id={id + "light"}>
            <stop stopColor="#fbe0ac" />
            <stop offset=".34" stopColor="#61a7a3" />
            <stop offset="1" stopColor="#102736" />
          </radialGradient>
          <linearGradient id={id + "tide"} x2="0" y2="1">
            <stop stopColor="#437679" />
            <stop offset="1" stopColor="#0e1a32" />
          </linearGradient>
        </defs>
        <rect width="600" height="202" fill="#0e182b" />
        <path
          d="M190 157V95Q190 29 300 3Q410 29 410 95V157Z"
          fill={`url(#${id}light)`}
          stroke="#bd946b"
          strokeWidth="3"
        />
        <g stroke="#132a3c" fill="none" strokeWidth="4">
          <path d="M300 6V155M229 153V97Q229 40 300 11Q371 40 371 97V153" />
          <circle cx="300" cy="81" r="39" />
          <path d="M262 81H338M300 41L324 81 300 121 276 81Z" />
        </g>
        <circle cx="300" cy="81" r="9" fill="#ffe8b1" className={styles.glow} />
        {[false, true].map((reverse) => (
          <g key={String(reverse)} transform={reverse ? "translate(600) scale(-1 1)" : undefined}>
            {[0, 1, 2, 3, 4].map((row) => (
              <g key={row} transform={`translate(0 ${row * 29})`}>
                {Array.from({ length: 21 }, (_, i) => (
                  <path
                    key={i}
                    d={`M${5 + i * 7} 27v-${18 + ((i * 11 + row * 3) % 9)}`}
                    strokeWidth="5"
                    stroke={
                      ["#375566", "#896451", "#47405b", "#2b797e"][(row + i * i + i * row) % 4]
                    }
                  />
                ))}
                <path d="M0 27H150" stroke="#94765d" strokeWidth="2" />
              </g>
            ))}
            <path
              d="M142 0H200L184 22V133L208 152H130L153 133V22Z"
              fill="#1b3243"
              stroke="#c8a06c"
              strokeWidth="2"
            />
            <path d="M165 18V127M174 18V127M145 136H192" stroke="#46697a" strokeWidth="4" />
            <path d="M101 0V51l-10 13 3 22 7 6 7-6 3-22-10-13" fill="#d2975e" stroke="#ffdb96" />
            <path d="M97 66h8l-2 17h-4Z" fill="#fff3bb" />
          </g>
        ))}
        <rect y="151" width="600" height="51" fill={`url(#${id}tide)`} />
        <g className={styles.water}>
          {Array.from({ length: 44 }, (_, i) => (
            <path
              key={i}
              d={`M${(i * 53) % 600} ${155 + ((i * 7) % 44)}h${8 + (i % 24)}`}
              stroke="#e1c58f"
              opacity=".45"
            />
          ))}
        </g>
        <path d="M190 202L252 135H348L410 202" fill="#1c2939" stroke="#c6906d" strokeWidth="2" />
        {[0, 1, 2, 3].map((i) => (
          <path
            key={i}
            d={`M${247 - i * 16} ${142 + i * 17}h${106 + i * 32}`}
            stroke="#987158"
            strokeWidth="4"
          />
        ))}
        <path
          d="M254 117L300 125 346 117 338 133 300 141 262 133Z"
          fill="#ffe0a7"
          stroke="#a47855"
          strokeWidth="3"
        />
      </svg>
      <ol className={styles.passage}>
        <li>Quay stairs</li>
        <li aria-current={!hall ? "location" : undefined}>Salt Archive</li>
        <li aria-current={hall ? "location" : undefined}>Hall of Echoes</li>
      </ol>
    </section>
  )
}

const symbols = { l: Lamp, b: Bell, m: Moon }

export function ArchivePress({
  order,
  setOrder,
  options,
  choose,
  pending,
  retry,
}: {
  order: string
  setOrder: (order: string) => void
  options: TideOption[]
  choose: (action: string) => void
  pending: boolean
  retry: boolean
}) {
  const selected = options.find((option) => option.id === order)
  return (
    <section className={styles.press} aria-label="Archive press">
      <p>Choose all three seals in order. You can undo a mark before pressing.</p>
      <div className={styles.seals} role="group" aria-label="Seals" onKeyDown={event => navigateButtons(event)}>
        {(Object.keys(seals) as Seal[]).map((mark) => {
          const Icon = symbols[mark]
          const position = order.indexOf(mark)
          return (
            <button
              key={mark}
              type="button"
              disabled={pending || retry}
              aria-pressed={position >= 0}
              aria-label={`${seals[mark]} seal${position >= 0 ? ", position " + (position + 1) : ""}`}
              onClick={() => setOrder(toggleSeal(order, mark))}
            >
              <Icon size={25} aria-hidden />
              <span>{seals[mark]}</span>
              <b key={position}>{position < 0 ? "·" : position + 1}</b>
            </button>
          )
        })}
      </div>
      <div className={styles.imprint}>
        <span role="status">{order ? describeOrder(order) : "No seals placed"}</span>
        <button
          type="button"
          disabled={!order || pending || retry}
          onClick={() => setOrder(order.slice(0, -1))}
        >
          <Undo2 aria-hidden size={16} /> Undo
        </button>
      </div>
      <div className={styles.actions}>
        <button
          type="button"
          disabled={!selected || pending}
          onClick={() => selected && choose(selected.id)}
        >
          <span>
            <strong>{retry ? "Retry · " : ""}Press the seals</strong>
            <small>{options[0]?.stake}</small>
          </span>
        </button>
      </div>
    </section>
  )
}
