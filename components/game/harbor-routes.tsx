import { navigateButtons } from "./command-form"
import { useId } from "react"
import { HarborSprite } from "../character/harbor-sprite"
import styles from "./harbor-routes.module.css"

export const harborStops = [
  { id: "tavern", name: "Tavern", x: 50, y: 69 },
  { id: "tower", name: "Tower", x: 150, y: 52 },
  { id: "garden", name: "Garden", x: 250, y: 64 },
  { id: "quay", name: "Harbor Docks", x: 350, y: 77 },
] as const

type Stop = (typeof harborStops)[number]["id"]

export function HarborRoutes({
  at,
  look,
  ancestry,
  travel,
  pending,
}: {
  at?: Stop
  look?: string
  ancestry?: string
  travel: (place: Stop) => void
  pending: boolean
}) {
  const sky = useId()
  return (
    <nav aria-label="Harbor destinations" onKeyDown={event => navigateButtons(event)} aria-busy={pending} className={styles.chart}>
      <svg viewBox="0 0 400 94" aria-hidden="true" focusable="false" strokeLinejoin="round">
        <defs>
          <linearGradient id={sky} x2="0" y2="1">
            <stop stopColor="#081929" />
            <stop offset="1" stopColor="#516079" />
          </linearGradient>
        </defs>
        <path d="M0 0H400V66H0Z" fill={`url(#${sky})`} />
        <circle cx="301" cy="22" r="13" fill="#ffe9ad" />
        <circle cx="301" cy="22" r="17" stroke="#f2b973" fill="none" opacity=".5" />
        <path fill="#ffe3a2" d="M81 6l2 6 4 1-4 2-2 5-1-5-5-2 5-1ZM203 15l1 5 5 1-5 2-1 5-2-5-5-2 5-1Z" />
        <path d="M16 14h2m44-5h2m34 16h2m18-14h2m63 2h2m44 3h2m37-7h2m63 4h2m40 13h2" stroke="#fff1cc" strokeWidth="2" />
        <path d="M0 43 32 22 71 49 109 25 131 38 155 18 198 46 235 30 285 55 329 30 360 50 400 32V72H0Z" fill="#182e42" />
        <path d="M0 56H400V94H0Z" fill="#133d55" />
        <path d="M2 89H43M232 89H274M283 85H297M354 90H390M302 58H330M363 59H397M376 80H394" stroke="#58a7ad" strokeWidth="1.5" />
        <path d="M0 60 41 50 80 53 108 47 124 37 171 37 189 51 246 40 279 49 304 67 318 78 276 77 259 82 205 71 185 74 164 66 124 64 102 77 85 76 69 83 14 79 0 84Z" fill="#226459" stroke="#69a78c" strokeWidth="2" />
        <path d="M5 85 25 82 71 86 91 80M102 81 127 68 162 70M173 73 184 78 205 75 260 87 278 81 315 82" stroke="#99e2ce" fill="none" strokeDasharray="15 4" />

        {/* The inn and its timber sign */}
        <path d="M30 62V41L44 29 64 39V62Z" fill="#903e36" stroke="#291c2b" strokeWidth="2" />
        <path d="M24 43 42 23H61L73 43H52L42 32 33 43Z" fill="#e58943" stroke="#ffcb7e" strokeWidth="2" />
        <path d="M35 48H42V57H35ZM53 48H59V55H53Z" fill="#ffdc88" />
        <path d="M66 58V40H78V47" fill="none" stroke="#412735" strokeWidth="3" />
        <path d="M74 46H82V54H74Z" fill="#ffe197" />

        {/* The lens tower */}
        <path d="M134 45V24H166V45L172 49H128Z" fill="#a46348" stroke="#302034" strokeWidth="2" />
        <path d="M129 25Q132 9 150 7Q168 9 171 25Z" fill="#f2a24d" stroke="#ffdc86" strokeWidth="2" />
        <path d="M150 3V13M135 21H165M138 31V40M162 31V40" stroke="#fff0ac" strokeWidth="3" />
        <circle cx="150" cy="26" r="10" fill="#17496a" stroke="#ffda81" strokeWidth="3" />
        <path d="M150 18 155 26 150 34 145 26Z" fill="#8efff6" />

        {/* The pear arch */}
        <path d="M237 58V46A13 13 0 0 1 263 46V58" stroke="#ffcd84" fill="none" strokeWidth="4" />
        {[224, 275].map(x => (
          <g key={x} transform={`translate(${x} 33)`}>
            <path d="M0 25V7L-7 1M0 12 9 3" stroke="#49253b" strokeWidth="4" fill="none" />
            <path d="M-14 3Q-24-8-9-13Q2-25 11-13Q23-11 15 3Q10 13 0 7Q-7 13-14 3" fill="#d36387" />
            <path d="M-13-4Q-8-12-3-9Q5-17 11-7" stroke="#ffc7ae" strokeWidth="4" fill="none" />
            <circle cx="10" cy="12" r="3" fill="#ffe5a0" />
          </g>
        ))}

        {/* Pier and last ferry */}
        <path d="M299 67H371V80H299Z" fill="#915339" stroke="#d49057" strokeWidth="2" />
        <path d="M311 64V86M328 64V86M367 64V86" stroke="#613931" strokeWidth="4" />
        <path d="M376 37V67M359 57H395L385 66H368Z" stroke="#f5b16f" fill="#623033" strokeWidth="2" />
        <path d="M373 35V54H359ZM379 41 392 54H379Z" fill="#ffe397" />
        <path d="M340 68V45" stroke="#604231" strokeWidth="4" />
        <circle cx="340" cy="42" r="10" fill="#fdc353" opacity=".24" />
        <path d="M336 37H344V47H336Z" fill="#fff5ab" />

        <path d="M50 69Q91 69 110 56T150 52Q185 60 214 59T250 64Q287 74 350 77"
          stroke="#ffe6a7" strokeDasharray="4 4" strokeWidth="2.5" fill="none" />
        {harborStops.map(({ id, x, y }) => (
          <g key={id} transform={`translate(${x} ${y})`}>
            {at === id ? (
              <g transform={id === "quay" ? "translate(-22 4)" : "translate(22 8)"}>
                <ellipse className={styles.pulse} rx="21" ry="7" fill="#ffcf64" opacity=".5" />
                <ellipse rx="15" ry="4" fill="#17273c" stroke="#ffe59e" strokeWidth="2" />
                <g className={styles.traveler} transform="translate(-20 -51)">
                  <HarborSprite actor="hero" look={look} ancestry={ancestry} size={52.5} />
                </g>
              </g>
            ) : (
              <circle r="4" fill="#17273c" stroke="#fff0c4" strokeWidth="2" />
            )}
          </g>
        ))}
      </svg>
      <div className={styles.stops}>
        {harborStops.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            aria-current={at === id ? "location" : undefined}
            disabled={pending || at === id}
            onClick={() => travel(id)}
          >
            {name}
          </button>
        ))}
      </div>
    </nav>
  )
}
