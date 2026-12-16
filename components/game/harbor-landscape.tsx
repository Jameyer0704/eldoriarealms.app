import { useId } from "react"
import styles from "./harbor-landscape.module.css"

// Both the engraved trail and the traveller use the same geometry.
export const harborRoutes = [
  "M130 294Q188 283 204 238T268 189Q315 181 327 150Q333 128 374 126",
  "M374 126Q426 125 447 161T504 213Q535 221 541 248T590 273",
  "M590 273Q563 308 505 298L454 287Q361 259 269 289L203 309Q158 316 130 294",
] as const

const coasts = [
  "M-6 130 41 129 64 144 103 148 138 170 168 165 220 187 236 206 228 226 237 252 214 266 233 298 211 327 182 327 165 343 108 345 83 335 49 345 24 332-6 335Z",
  "M266 111 302 92 333 87 348 76 403 76 430 92 465 98 488 125 479 146 465 157 452 175 408 178 384 165 343 169 327 185 297 183 266 197 239 184 245 157 268 143 257 129Z",
  "M724 106 683 111 663 128 622 127 595 154 553 145 536 159 513 161 496 194 480 208 488 232 466 262 477 279 474 301 492 320 523 316 555 330 589 318 620 324 661 307 683 309 707 295 724 299Z",
]

export function HarborLandscape({ step, ferry }: { step: number; ferry?: boolean }) {
  const prefix = useId()
  const ref = (name: string) => `#${prefix}-${name}`
  const fill = (name: string) => `url(${ref(name)})`
  const dawn = step === 4 || step === 8 || step === 14
  const atLens = step === 1 || step === 5
  const bloom = step === 2 || step === 6
  const sailing = ferry && step > 0 && step < 3
  const afterCrossing = ferry && step >= 3

  return (
    <svg
      viewBox="0 0 720 420"
      className={styles.harbor}
      aria-hidden="true"
      focusable="false"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id={prefix + "-sky"} x2="0" y2="1">
          <stop stopColor={dawn ? "#855777" : "#071930"} />
          <stop offset=".61" stopColor={dawn ? "#fca578" : "#2b506a"} />
          <stop offset="1" stopColor={dawn ? "#fff2ae" : "#de9367"} />
        </linearGradient>
        <linearGradient id={prefix + "-water"} x2="0" y2="1">
          <stop stopColor="#32798a" />
          <stop offset=".55" stopColor="#104562" />
          <stop offset="1" stopColor="#071e3d" />
        </linearGradient>
        <linearGradient id={prefix + "-grass"} x2=".3" y2="1">
          <stop stopColor="#225050" />
          <stop offset=".62" stopColor="#338272" />
          <stop offset="1" stopColor="#18565e" />
        </linearGradient>
        <linearGradient id={prefix + "-gold"} x2=".86" y2=".3">
          <stop stopColor="#9c4c29" />
          <stop offset=".45" stopColor="#eb9a46" />
          <stop offset=".72" stopColor="#ffe9a0" />
          <stop offset="1" stopColor="#a0582d" />
        </linearGradient>
        <radialGradient id={prefix + "-light"}>
          <stop stopColor="#fff4b0" />
          <stop offset=".33" stopColor="#ffbe57" stopOpacity=".55" />
          <stop offset="1" stopColor="#ff9637" stopOpacity="0" />
        </radialGradient>
        <pattern id={prefix + "-waves"} patternUnits="userSpaceOnUse" width="93" height="48">
          <path
            d="M4 32h16m10-3h7m7 11h19M66 12h24M37 9h7M8 16h11"
            stroke="#4bb0b8"
            strokeWidth="2"
            opacity=".38"
          />
          <path d="M52 19q4 4 8 0t9 0M11 44h6" stroke="#99d8d5" opacity=".5" fill="none" />
        </pattern>
        <pattern id={prefix + "-tufts"} patternUnits="userSpaceOnUse" width="55" height="37">
          <path d="m13 14-2-5 4 3 4-6-2 8ZM43 25l-1-4 3 2 3-4-1 6Z" fill="#143c46" />
          <path d="M28 32h6M6 20h4M42 4h3" stroke="#82bd85" strokeWidth="2" />
        </pattern>
        <path
          id={prefix + "-star"}
          d="M0-6 1.3-1.3 5 0 1.3 1.3 0 6-1.3 1.3-5 0-1.3-1.3Z"
          fill="#fff0b1"
        />
        <g id={prefix + "-lightpost"}>
          <path d="M-5 1H5M0 0V-21" stroke="#122637" strokeWidth="4" />
          <circle cy="-21" r="18" fill={fill("light")} />
          <path d="M-4-26H4L3-16H-3Z" fill="#fff2a1" stroke="#9a4f28" />
          <path d="M-6-26 0-31 6-26Z" fill="#26233a" />
        </g>
        <g id={prefix + "-pine"}>
          <ellipse rx="10" ry="4" fill="#0a2f40" opacity=".76" />
          <path d="M-2 0V-18H2V0" fill="#4f3d37" />
          <path
            d="M0-57-10-29-6-30-14-15-9-17-17-6Q0-1 17-6L9-17 14-15 6-30 10-29Z"
            fill="#102f3d"
          />
          <path d="M0-57 0-33-9-29ZM-1-39V-24L-13-15ZM-1-24V-10L-16-6Z" fill="#245f57" />
          <path d="m0-56-7 20m4 9-8 10m7 4-7 5" stroke="#59a479" strokeWidth="1.5" />
        </g>
        <g id={prefix + "-house"}>
          <path d="M-28 2H30L42-7H-13Z" fill="#102c37" />
          <path d="M-25 0V-29L-4-44 26-28V0Z" fill="#733e31" stroke="#102536" strokeWidth="2" />
          <path d="M-13-31H25V-1H-13Z" fill="#bd7751" />
          <path
            d="M-32-24-18-50H18L33-23H-8L-18-42Z"
            fill={fill("gold")}
            stroke="#4c312a"
            strokeWidth="2"
          />
          <path
            d="M-18-50-7-24M-29-24-17-44M-14-42H22M-10-34H27M-6-26H31"
            stroke="#ffdd84"
            strokeWidth="2"
          />
          <path d="M-9-22V0H2V-14Q7-22 12-14V0H23V-22Z" fill="#432e33" />
          <path d="M-6-16V-6H-1V-16ZM15-16H20V-6H15ZM-20-23H-15V-14H-20Z" fill="#ffdd82" />
          <circle cx="17" cy="-10" r="13" fill={fill("light")} opacity=".5" />
        </g>
        <g id={prefix + "-pear"}>
          <ellipse rx="22" ry="7" fill="#0c3244" opacity=".75" />
          <path
            d="M-8 2Q2-19-13-42M6 1Q-1-19 14-39M0 0V-39"
            fill="none"
            stroke="#38253c"
            strokeWidth="6"
          />
          <path d="M-2-2V-26L-14-39M-2-11 12-35" fill="none" stroke="#c06a58" strokeWidth="2" />
          <path
            d="M-22-30Q-42-41-27-55Q-31-68-13-71Q6-89 17-70Q34-72 31-53Q44-38 26-31Q17-21 5-32Q-9-18-22-30"
            fill="#663653"
            stroke="#38233d"
            strokeWidth="2"
          />
          <path
            d="M-31-43Q-36-55-23-56Q-27-73-11-70Q6-87 18-65Q29-68 30-51Q16-57 12-47Q2-34-8-45Q-15-35-31-43"
            fill={bloom ? "#ec8e99" : "#bb6379"}
          />
          <path
            d="M-25-55Q-20-69-7-65Q2-83 13-67L3-61-5-63-11-55ZM17-49Q24-57 32-48L25-43Z"
            fill="#ffc3a8"
          />
          <path d="M-20-50h5m20-7h4M-8-33h4m21-5h3" stroke="#fff0cf" strokeWidth="4" />
          <path d="M-18-37v14m36-17v12" stroke="#ecc883" />
          <circle cx="-18" cy="-22" r="3" fill="#ffe77b" />
          <circle cx="18" cy="-27" r="3" fill="#ffdf87" />
        </g>
        <g id={prefix + "-skiff"}>
          <path d="M-24 0H27L13 9H-15Z" fill="#391f28" stroke="#ec9e53" strokeWidth="2" />
          <path d="M-1-36V0M-20 14H21M-7 18H3" stroke="#e9b978" strokeWidth="2" />
          <path d="M-4-34-20-4H-4ZM3-26V-4H20Z" fill="#f0cd87" />
        </g>
      </defs>

      {/* The bay beyond the observatory */}
      <path d="M0 0H720V112H0Z" fill={fill("sky")} />
      <circle cx="544" cy="51" r="80" fill={fill("light")} opacity=".58" />
      <circle cx="544" cy="51" r="32" fill="#ffe7ab" />
      <circle cx="544" cy="51" r="39" fill="none" stroke="#f8cb7c" opacity=".7" />
      {atLens && ferry && <circle cx="486" cy="31" r="11" fill="#b8faff" />}
      <g opacity={dawn ? ".35" : "1"}>
        {[
          [45, 38],
          [141, 18],
          [241, 33],
          [288, 12],
          [432, 32],
          [608, 19],
          [662, 43],
        ].map(([x, y]) => (
          <use href={ref("star")} key={x} x={x} y={y} />
        ))}
        {Array.from({ length: 38 }, (_, i) => (
          <circle key={i} cx={(i * 73) % 717} cy={6 + ((i * 29) % 53)} r="1.1" fill="#ebe5c5" />
        ))}
      </g>
      <path
        d="M509 59q6-3 8 1 3-5 9-4m-31-8q4-2 6 2 3-5 7-3m-28 14q4-1 6 2 2-4 6-3"
        fill="none"
        stroke="#14233d"
        strokeWidth="1.8"
      />
      <path
        d="M0 75 55 46 109 67 151 46 188 71 253 53 309 76 387 51 466 83 500 72 586 85 644 37 694 66 720 38V117H0Z"
        fill="#34425a"
      />
      <path
        d="M0 46 86 82 149 79 227 95 260 72 322 88 420 65 468 84 543 96 571 92 632 62 687 72 720 42V117H0Z"
        fill="#152c42"
      />
      <path d="M0 102H720V420H0Z" fill={fill("water")} />
      <path d="M0 102H720V420H0Z" fill={fill("waves")} />
      <g className={styles.reflection} stroke="#ffca73" strokeWidth="2">
        <path d="M502 105h75m-64 5h40m-21 5h48m-66 6h26m5 4h12m-24 6h14" />
      </g>
      <use href={ref("skiff")} transform="translate(211 129) scale(.72)" />
      <use href={ref("skiff")} transform="translate(431 228) scale(.65)" />

      {/* Rock shelves under the three grassy shorelines */}
      {coasts.map((d) => (
        <g key={d}>
          <path
            d={d}
            transform="translate(0 14)"
            fill="#143346"
            stroke="#307b87"
            strokeWidth="14"
          />
          <path
            d={d}
            transform="translate(0 15)"
            fill="none"
            stroke="#a3eee1"
            strokeDasharray="36 6 9 5"
            strokeWidth="3"
          />
          <path d={d} transform="translate(0 9)" fill="#1e4550" stroke="#102a3c" strokeWidth="5" />
          <path d={d} fill={fill("grass")} stroke="#83ad76" strokeWidth="3" />
          <path d={d} fill={fill("tufts")} opacity=".77" />
        </g>
      ))}
      {/* A viaduct spans the mouth of the harbor. */}
      <path
        d="M207 305Q361 242 503 301V330H468Q451 290 430 320L414 317Q395 276 377 313H346Q325 275 308 317L291 321Q271 288 253 332H207Z"
        fill="#122538"
        stroke="#172334"
        strokeWidth="4"
      />
      <path
        d="M467 330Q451 290 430 320M414 317Q395 276 377 313M346 313Q325 275 308 317M291 321Q271 288 253 332"
        stroke="#8e6b51"
        strokeWidth="4"
        fill="none"
      />
      {[
        [241, 329],
        [299, 320],
        [360, 315],
        [422, 320],
        [476, 329],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <path d="M-5-33H5V0H-5Z" fill="#344356" />
          <path d="M-6-2H6M-5-10H5M-5-18H5" stroke="#8d7764" strokeWidth="2" />
          <path d="M-11 0H11M-3 4H18" stroke="#76cfc2" strokeWidth="2" />
        </g>
      ))}
      {harborRoutes.map((d) => (
        <g key={d} fill="none">
          <path d={d} stroke="#193638" strokeWidth="26" />
          <path d={d} stroke="#9c643c" strokeWidth="21" />
          <path d={d} stroke="#ebbf76" strokeWidth="17" />
          <path d={d} stroke="#ffdd94" strokeWidth="12" />
        </g>
      ))}
      <g stroke="#74452a" strokeWidth="4" fill="none">
        <path d={harborRoutes[0]} transform="translate(-2 -2)" strokeDasharray="2 16" />
        <path
          d={harborRoutes[0]}
          transform="translate(2 2)"
          strokeDasharray="2 16"
          strokeDashoffset="9"
        />
        <path d={harborRoutes[1]} transform="translate(2 -2)" strokeDasharray="2 16" />
        <path
          d={harborRoutes[1]}
          transform="translate(-2 2)"
          strokeDasharray="2 16"
          strokeDashoffset="9"
        />
        <path d={harborRoutes[2]} transform="translate(0 -2.5)" strokeDasharray="2 16" />
        <path
          d={harborRoutes[2]}
          transform="translate(0 2.5)"
          strokeDasharray="2 16"
          strokeDashoffset="9"
        />
      </g>
      {[
        [130, 294],
        [374, 126],
        [590, 273],
      ].map(([x, y]) => (
        <g key={x} transform={`translate(${x} ${y})`}>
          <ellipse rx="19" ry="13" fill="#e2a960" stroke="#66462c" strokeWidth="2" />
          <ellipse rx="14" ry="9" fill="#ffe2a4" />
          <path d="M0-9 3-2 12 0 3 2 0 9-3 2-12 0-3-2Z" fill="#bf7141" />
        </g>
      ))}
      {[
        [226, 203],
        [292, 163],
        [411, 109],
        [509, 196],
        [257, 308],
        [320, 294],
        [402, 294],
        [454, 302],
      ].map(([x, y]) => (
        <use key={x} href={ref("lightpost")} x={x} y={y} />
      ))}

      {/* Lantern Quay, stepped roofs and an oak landing */}
      {[
        [4, 191, 1.5],
        [29, 175, 1.2],
        [55, 179, 1.4],
        [86, 159, 1.1],
        [106, 182, 1.5],
        [130, 180, 1],
        [158, 195, 1.2],
        [193, 208, 1.3],
        [222, 188, 0.87],
        [307, 128, 1],
        [277, 141, 0.78],
        [437, 119, 0.87],
        [459, 107, 1.19],
        [481, 116, 0.67],
        [666, 165, 1.3],
        [694, 137, 1.4],
        [715, 149, 1.25],
      ].map(([x, y, s]) => (
        <use key={x} href={ref("pine")} transform={`translate(${x} ${y}) scale(${s})`} />
      ))}
      <use href={ref("house")} transform="translate(42 196) scale(.9)" />
      <use href={ref("house")} transform="translate(89 218) scale(1.15)" />
      <use href={ref("house")} transform="translate(26 241) scale(1.2)" />
      <use href={ref("house")} transform="translate(171 229) scale(.9)" />
      <use href={ref("house")} transform="translate(129 239) scale(1.14)" />
      <g transform="translate(126 189)">
        <path d="M-16 9V-26H15V9Z" fill="#412d37" stroke="#ea9c57" strokeWidth="2" />
        <path d="M-12 2V-20H-5V2ZM1 2V-20H9V2Z" fill="#ffd881" />
        <path d="M0-70V-26" stroke="#fec46c" strokeWidth="2" />
        <path
          d="M-24-23Q-9-36 0-61Q8-34 24-23Z"
          fill={fill("gold")}
          stroke="#ffdf86"
          strokeWidth="2"
        />
        <path d="M1-69 28-62 1-56Z" fill="#d7523b" />
        <circle cy="-7" r="30" fill={fill("light")} opacity=".52" />
      </g>
      <path
        d="M47 210Q79 258 127 232M127 232Q159 256 204 218"
        stroke="#4c2e36"
        strokeWidth="2"
        fill="none"
      />
      {[
        [61, 226],
        [81, 237],
        [101, 238],
        [150, 241],
        [172, 239],
        [195, 226],
      ].map(([x, y]) => (
        <g key={x}>
          <circle cx={x} cy={y} r="12" fill={fill("light")} />
          <rect x={x - 3} y={y - 2} width="6" height="8" rx="2" fill="#ffd378" />
        </g>
      ))}
      <path
        d="M28 315H183V336H208V377H177V348H106V369H74V348H28Z"
        fill="#322a32"
        stroke="#081b2b"
        strokeWidth="5"
      />
      <path
        d="M29 310H183V333H208V367H177V341H106V362H74V341H29Z"
        fill="#a86743"
        stroke="#fdc27b"
        strokeWidth="3"
      />
      <path
        d="M35 314V338M34 317H177M34 330H179M80 347H100M80 355H100M183 343H203M183 353H203"
        fill="none"
        stroke="#684032"
        strokeWidth="2"
      />
      <path
        d="M41 324H176"
        stroke="#ce8a50"
        strokeWidth="25"
        strokeDasharray="8 3"
        strokeLinecap="butt"
      />
      {Array.from({ length: 12 }, (_, i) => (
        <g key={i} transform={`translate(${42 + i * 12} 337)`}>
          <path d="M0 6V-5" stroke="#3e3031" strokeWidth="4" />
          {afterCrossing ? (
            <path d="M0-4 8-8 5-4 9-2 0-1Z" fill="#fff7d9" />
          ) : (
            <rect x="-2.5" y="-8" width="5" height="6" rx="1" fill="#ffe793" />
          )}
        </g>
      ))}
      <use href={ref("lightpost")} x="91" y="300" />
      <use href={ref("lightpost")} x="176" y="311" />
      <g transform={sailing ? "translate(403 380)" : "translate(263 369)"}>
        <g className={styles.ferry}>
          <path d="M-75 6H-46M-54 14H45M-22 19H53M38 4H67" stroke="#9aece6" strokeWidth="2" />
          <path d="M-50-9Q0-3 51-12L34 8H-35Z" fill="#482b36" stroke="#e1965c" strokeWidth="3" />
          <path d="M-27-11V-30H22V-11" fill="#72392d" stroke="#ffcc81" strokeWidth="2" />
          <path d="M-35-28-23-39H20L33-28Z" fill="#d85c3d" stroke="#ffbe6f" strokeWidth="2" />
          <path
            d="M-18-19H17"
            stroke="#ffe584"
            strokeWidth="10"
            strokeDasharray="6 5"
            strokeLinecap="butt"
            opacity={afterCrossing ? 0.27 : 1}
          />
          <path d="M39-12V-31" stroke="#d5985b" strokeWidth="2" />
          <circle cx="39" cy="-32" r="13" fill={fill("light")} />
          <circle cx="39" cy="-32" r="4" fill="#fff09f" />
        </g>
      </g>

      {/* The rotating brass lens and copper observatory */}
      <g transform="translate(374 0)">
        <path d="M-55 96-41 78H40L56 96 44 104H-43Z" fill="#162836" />
        <path d="M-44 89H43M-47 94H47" stroke="#d49d63" strokeWidth="3" />
        <path d="M-33 87V42H33V87Z" fill="#835649" stroke="#362c3d" strokeWidth="3" />
        <path d="M-22 87V44H20V87Z" fill="#bc8252" />
        <path d="M-27 80V62H-19V80M18 80V62H26V80" fill="#ffe8a1" />
        <path d="M-10 87V71Q0 56 10 71V87" fill="#102d43" />
        <path
          d="M-43 47-34 38Q-32 15 0 11Q31 15 35 38L43 47Z"
          fill={fill("gold")}
          stroke="#352533"
          strokeWidth="3"
        />
        <path
          d="M-36 39H36M-23 38Q-21 16 0 11Q20 17 22 38M-3 12V4"
          stroke="#fff0ab"
          strokeWidth="2"
          fill="none"
        />
        <circle cy="47" r="38" fill={fill("light")} opacity={atLens ? 1 : 0.4} />
        <circle cy="47" r="21" fill="#112840" stroke="#efb95d" strokeWidth="4" />
        <ellipse
          cy="47"
          rx="32"
          ry="10"
          transform="rotate(-26 0 47)"
          fill="none"
          stroke="#ffdf93"
          strokeWidth="3"
        />
        <circle
          cy="47"
          r="12"
          fill={atLens && !ferry ? "#f58732" : "#45becb"}
          stroke="#fff3b3"
          strokeWidth="2"
        />
        <use href={ref("star")} transform="translate(0 47) scale(1.45)" />
        <use href={ref("star")} transform="translate(0 8) scale(1.2)" />
      </g>

      {/* The moon gate and pear orchard */}
      <use href={ref("pear")} transform="translate(604 170) scale(.83)" />
      <use href={ref("pear")} transform="translate(650 182) scale(.99)" />
      <use href={ref("pear")} transform="translate(551 205)" />
      <path
        d="M563 213V186A27 27 0 0 1 617 186V213"
        stroke="#172737"
        fill="none"
        strokeWidth="14"
      />
      <path
        d="M563 213V186A27 27 0 0 1 617 186V213M551 211H575M605 211H629"
        stroke="#eed6a3"
        fill="none"
        strokeWidth="5"
      />
      <path d="M590 143Q569 162 597 168Q578 177 574 160Q575 146 590 143Z" fill="#fff0bb" />
      <use href={ref("pear")} transform="translate(698 206) scale(1.36)" />
      <use href={ref("pear")} transform="translate(643 234) scale(1.09)" />
      <use href={ref("pear")} transform="translate(696 270) scale(.9)" />
      <use href={ref("lightpost")} x="644" y="282" />
      <use href={ref("lightpost")} x="552" y="246" />
      {bloom && (
        <g className={styles.petals} fill="#ffe7d6">
          {Array.from({ length: 24 }, (_, index) => (
            <path
              key={index}
              d={`M${534 + ((index * 37) % 169)} ${158 + ((index * 29) % 136)}q8-6 5 0t-5 0`}
            />
          ))}
        </g>
      )}

      <path
        d="M539 380q24-6 34-26l11-7m-37 41 14-14m-43 28 9-5m-396-6-20-6M33 357l-8-7"
        fill="none"
        stroke="#89ded8"
        strokeWidth="2"
      />
      <path
        d="M536 420Q542 400 556 388L582 377 612 355 627 338 655 326 683 302"
        stroke="#225467"
        strokeWidth="14"
        fill="none"
      />
      {/* Foreground shoals */}
      <path
        d="M0 289 36 305 49 334 37 346 47 366 100 390 112 405 170 420H0ZM720 270 687 285 677 317 628 332 618 356 579 369 547 420H720Z"
        fill="#0a1b31"
        stroke="#4b9292"
        strokeWidth="3"
      />
      {[
        [0, 325, 1.48],
        [33, 337, 1.23],
        [12, 365, 1.45],
        [45, 392, 1.19],
        [78, 419, 1.1],
        [103, 425, 0.76],
        [587, 415, 1.02],
        [614, 397, 1.1],
        [649, 380, 1.32],
        [688, 386, 1.4],
        [705, 332, 1.38],
        [718, 368, 1.4],
      ].map(([x, y, s]) => (
        <use key={x} href={ref("pine")} transform={`translate(${x} ${y}) scale(${s})`} />
      ))}
      <path d="M518 420 588 395 625 402 661 369 684 373 720 351V420Z" fill="#08182c" />
      <path
        d="M637 393 661 369 684 373 720 351M559 406 588 395 625 402"
        fill="none"
        stroke="#295464"
        strokeWidth="3"
      />
    </svg>
  )
}
