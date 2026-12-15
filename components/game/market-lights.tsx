import { useId } from "react"
import type { FinchPath } from "@/lib/game/night-market"
import styles from "./glass-finch.module.css"

// Both the saved story and the journal can be mounted at the same time.
export function MarketLights({ path }: { path: FinchPath }) {
  const id = useId()
  const open = path === "town"
  return (
    <svg aria-hidden="true" viewBox="0 0 320 135" className={styles.harbor}>
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={open ? "#0c2549" : "#231d45"} />
          <stop offset=".68" stopColor={open ? "#507e86" : "#a26577"} />
          <stop offset="1" stopColor="#0e2534" />
        </linearGradient>
        <radialGradient id={id + "lamp"}>
          <stop stopColor="#ffdd87" stopOpacity=".68" />
          <stop offset="1" stopColor="#eb9756" stopOpacity="0" />
        </radialGradient>
      </defs>
      <path fill={`url(#${id})`} d="M0 0h320v135H0z" />
      <circle cx="180" cy="51" r="20" fill="#ffe9b2" />
      <path fill="#2d405d" d="m0 84 85-39 32 24 30-5 12 7 64-19 97 36z" />
      <path
        fill="#142d40"
        d="M0 72h99v-7l8-9 8 9v12h14v-9l6-4 7 4v12h66V58l6-14 6 14v15h13l8-9 10 9h69v27H0z"
      />
      <path fill="#19536a" d="M0 84h320v51H0z" />
      <path
        stroke="#f4c884"
        opacity=".85"
        d="M169 86h21m-29 4h20m-8 5h24m-36 5h28m-16 6h9M107 67v6m108-14v8"
      />
      <path
        fill="#101e30"
        d="M0 52h72v48h30v8h17v9h21v9h17v9H0zM320 54h-71v45h-26v10h-20v13h-19v13h136z"
      />
      <path stroke="#72aaa7" fill="none" d="M68 100h34v8h17v9h21v9h17m91-27h-25v10h-20v13h-19" />
      {open ? (
        <g stroke="#deb375" strokeLinejoin="round">
          <path fill="#135269" d="M0 10 72 33l33 35-105-8zM320 9l-65 22-36 37 101-10z" />
          <path fill="#36818a" d="m0 27 78 39-23-2L0 47zm320-6-63 43 26-3 37-26z" />
          <path d="M88 67v39m146-39v40" />
          <path fill="#6d3940" d="M0 96h69l8 39H0zM320 96h-63l-7 39h70z" />
          {[10, 29, 48, 263, 282, 301].map((x) => (
            <circle key={x} cx={x} cy="94" r="7" fill="#d48e41" />
          ))}
        </g>
      ) : (
        <g stroke="#d4ac82" fill="#241e3b">
          <path
            fillRule="evenodd"
            d="M-1-1h322v137h-65V65q0-34-96-63Q64 31 64 65v71H-1zM11 103V58Q11 40 31 29q20 11 20 29v45zM269 103V58q0-18 20-29 20 11 20 29v45z"
          />
          <path d="M-1 109h98l-8 26H-1zm321 0h-94l8 26h86z" fill="#643842" />
          {[30, 62].map((x) => (
            <path
              key={x}
              transform={`translate(${x} 95)`}
              fill="#8fbdba"
              d="M-11 0h22l-4 14H-7zM10 2q13 1 0 8"
            />
          ))}
          <path
            fill="#72c6c5"
            d="m253 104 19-14 5-15 12 4-6 7q-1 19-30 18l14-13-8-19 18 16-11 11"
          />
        </g>
      )}
      <path d="M0 9Q160 52 320 9" fill="none" stroke="#d8b487" />
      {[
        [36, 18],
        [93, 27],
        [148, 30],
        [224, 27],
        [284, 18],
      ].map(([x, y], i) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <g className={styles.lantern} style={{ animationDelay: i * 70 + "ms" }}>
            <circle cy="18" r="27" fill={`url(#${id}lamp)`} />
            <path
              stroke="#ffd996"
              fill={open ? "#6adee1" : "#ffaf66"}
              d="M0 0v8l7 8-7 12-7-12 7-8v21m-7-13H7"
            />
            <path stroke="#ffd996" d="M0 29v5" />
          </g>
        </g>
      ))}
    </svg>
  )
}
