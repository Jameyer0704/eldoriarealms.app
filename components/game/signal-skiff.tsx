import { useId } from "react"
import type { FinchPath } from "@/lib/game/night-market"
import styles from "./signal-skiff.module.css"

// An answer on the water, also described in the text next to this illustration.
export function SignalSkiff({ path }: { path: FinchPath }) {
  const id = useId()
  const publicQuay = path === "town"
  const light = publicQuay ? "#ffda86" : "#91f1e0"
  return (
    <svg aria-hidden="true" className={styles.sea} viewBox="0 0 360 110" fill="none">
      <defs>
        <linearGradient id={id} x2="0" y2="1">
          <stop stopColor={publicQuay ? "#20223f" : "#0c2342"} />
          <stop offset=".66" stopColor={publicQuay ? "#bd7961" : "#28697a"} />
          <stop offset=".68" stopColor="#173547" />
          <stop offset="1" stopColor="#081827" />
        </linearGradient>
        <radialGradient id={id + "-fire"}>
          <stop stopColor={light} />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="360" height="110" rx="12" fill={`url(#${id})`} />
      <path
        d="M32 16h3m64 16h2m227-7h2m-100-8h2M25 43h2m100-24h2"
        stroke="#fff0ce"
        strokeWidth="2"
      />
      <circle cx={publicQuay ? 92 : 262} cy="43" r="20" fill="#fff1ce" />
      <path d="M0 73V55l34-12 33 8 6-4 48 19 21-5 31 8 50-10 25 3 58-14 54 11V75Z" fill="#23304a" />
      <path
        d="M0 74V59h28V48l8-5 7 5v11h9V39l7-8 6 8v24h26v7h21v4M360 76V64h-37V37l-7-5-7 5v26h-12V54l-9-7-8 7v13h-18v9"
        fill="#101c30"
      />
      <path
        d="M16 63h3m16-11h3m19-10h4m0 9h-4m228 8h5m24-18h5m8 27h4"
        stroke={light}
        strokeWidth="3"
      />
      <g stroke={light} strokeLinecap="round" opacity=".65">
        <path d="M19 88h25m16 4h31m-14-12h24m6 5h8m112 2h50m4 7h17m-43-13h19m24 0h6" />
        <path d="M96 101h64m25-5h34m-6 7h22m60-4h34" opacity=".35" />
      </g>
      <g className={styles.skiff}>
        <path
          d="M124 73q48 10 102-4l-15 17h-74Z"
          stroke="#e9ba75"
          strokeWidth="1.5"
          fill="#081527"
        />
        <path
          d="M165 76V19l-30 48 30 4m5-46q33 10 39 41l-39 5Z"
          fill={publicQuay ? "#ebc899" : "#99cdc9"}
          stroke="#ffedc2"
          strokeWidth="1.6"
        />
        <path d="M165 18q-8-7-23 2l22 4M173 31q14 8 17 36" stroke="#99535a" strokeWidth="3" />
        <path d="M218 72V48h-6" stroke="#ffd989" strokeWidth="2" />
        <g className={styles.flame}>
          <circle cx="212" cy="55" r="23" fill={`url(#${id}-fire)`} />
          <path d="m212 48 5 7-5 7-5-7Z" fill={light} stroke="#fff2b8" />
        </g>
      </g>
    </svg>
  )
}
