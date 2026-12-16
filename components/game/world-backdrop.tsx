import { useId } from "react"
import styles from "./world-backdrop.module.css"

type Place = "tavern" | "garden" | "quay" | "court" | "tower" | "wilds" | "ruins"

// The floor of each set meets the actors' feet at (216, 280) and (504, 280).
export function WorldBackdrop({ place }: { place: Place }) {
  const id = useId()
  const link = (name: string) => `#${id}-${name}`
  const paint = (name: string) => `url(${link(name)})`
  const tavern = place === "tavern"
  const garden = place === "garden"
  const quay = place === "quay"
  const tower = place === "tower"
  const court = place === "court"
  const wilds = place === "wilds"
  const ruins = place === "ruins"
  const warm = tavern || quay
  const sunset = warm ? "#ffad5f" : ruins ? "#4b9f90" : garden ? "#d489a3" : "#628fb7"
  const moon = tower ? 512 : quay ? 265 : wilds ? 410 : 360
  const floor = tavern
    ? "#a3572e"
    : quay
      ? "#a67151"
      : wilds
        ? "#67855a"
        : ruins
          ? "#436766"
          : "#546079"

  return (
    <svg
      viewBox="0 0 720 330"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      focusable="false"
      className={styles.backdrop}
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <defs>
        <linearGradient id={id + "-sky"} x2="0" y2="1">
          <stop stopColor={warm ? "#3b3058" : "#09172e"} />
          <stop offset=".53" stopColor={warm ? "#bc5960" : ruins ? "#164454" : "#344779"} />
          <stop offset="1" stopColor={sunset} />
        </linearGradient>
        <linearGradient id={id + "-water"} x2="0" y2="1">
          <stop stopColor={quay ? "#bb6258" : "#487593"} />
          <stop offset="1" stopColor="#0a2844" />
        </linearGradient>
        <linearGradient id={id + "-floor"} x2="0" y2="1">
          <stop stopColor={floor} />
          <stop offset="1" stopColor={warm ? "#321931" : "#091626"} />
        </linearGradient>
        <linearGradient id={id + "-glass"} x2="0" y2="1">
          <stop stopColor="#ffdc7d" />
          <stop offset=".65" stopColor="#ec8033" />
          <stop offset="1" stopColor="#b03b25" />
        </linearGradient>
        <linearGradient id={id + "-brass"}>
          <stop stopColor="#c97134" />
          <stop offset=".38" stopColor="#ffeb98" />
          <stop offset=".85" stopColor="#cb7931" />
          <stop offset="1" stopColor="#784024" />
        </linearGradient>
        <radialGradient id={id + "-firelight"}>
          <stop stopColor="#fff7a3" />
          <stop offset=".28" stopColor="#ffab34" stopOpacity=".72" />
          <stop offset="1" stopColor="#fa6d2d" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "-moonlight"}>
          <stop stopColor="#fdffff" />
          <stop offset=".36" stopColor={ruins ? "#64ffe2" : "#ffefbd"} stopOpacity=".54" />
          <stop offset="1" stopColor="#ffe7b8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id={id + "-shade"}>
          <stop offset=".54" stopColor="#050d23" stopOpacity="0" />
          <stop offset="1" stopColor="#050c1b" stopOpacity=".55" />
        </radialGradient>
        <pattern id={id + "-brick"} width="56" height="30" patternUnits="userSpaceOnUse">
          <path d="M1 1H55V29H1Z" fill={tavern ? "#743928" : "#33495f"} />
          <path d="M0 16H56M28 16V30" fill="none" stroke="#0c1628" strokeWidth="2" opacity=".65" />
          <path d="M2 3H49M4 19H21M34 19H52" stroke="#eba672" opacity=".28" />
        </pattern>
        <pattern id={id + "-ripples"} width="79" height="37" patternUnits="userSpaceOnUse">
          <path
            d="M2 14H29M26 6H48M50 19H76M35 24H48M9 31H17"
            stroke="#c2fafa"
            strokeWidth="2"
            opacity=".26"
          />
        </pattern>
        <path
          id={id + "-spark"}
          d="M0-7 1.5-1.5 6 0 1.5 1.5 0 7-1.5 1.5-6 0-1.5-1.5Z"
          fill="#fff5b7"
        />
        <g id={id + "-lamp"}>
          <circle r="37" fill={paint("firelight")} opacity=".84" />
          <path
            d="M-9-10 0-21 9-10 7 12 0 17-7 12Z"
            fill="#392033"
            stroke="#cc793e"
            strokeWidth="2"
          />
          <path d="M-6-8H6L4 9H-4Z" fill="#ffdf72" />
          <path d="M-1-8H2V9H-1Z" fill="#fff8d4" />
          <circle r="25" fill={paint("firelight")} className={styles.flicker} opacity=".65" />
        </g>
        {(tavern || wilds) && (
          <g id={id + "-fire"}>
            <ellipse rx="88" ry="79" cy="-26" fill={paint("firelight")} opacity=".62" />
            <path
              d="M-34-2Q-51-24-30-41Q-32-32-21-27Q-7-45-17-66Q11-54 12-33Q18-35 24-53Q45-25 32-4Z"
              fill="#f86420"
            />
            <path
              className={styles.flame}
              d="M-26 0Q-39-17-21-24L-18-12Q2-29-6-54Q20-36 11-14Q24-18 24-33Q35-18 22 0Z"
              fill="#ffcf39"
            />
            <path d="M-12-2Q-18-14 1-29L4-13 13-18 14-2Z" fill="#fff5a8" />
            <path d="M-34 0L30-7M-26-6 34 0" stroke="#602b21" strokeWidth="8" />
            <path d="M-34-4 18-9M-35-9 30-1" stroke="#ff9a37" strokeWidth="2" />
          </g>
        )}
        {(wilds || ruins) && (
          <g id={id + "-pine"}>
            <path d="M-4 0V-85H4V0Z" fill="#0d1627" />
            <path
              d="M0-135-20-82-10-85-32-47-16-53-42-12-15-19 3-14 26-22 42-12 16-53 32-47 10-85 20-82Z"
              fill="#0c2638"
            />
            <path d="M1-126 18-84 6-88 25-52 11-59 34-20 7-38Z" fill="#20505a" />
          </g>
        )}
        {(garden || wilds || ruins) && (
          <g id={id + "-shrub"}>
            <path
              d="M-48 0Q-56-23-31-20Q-39-36-15-37Q1-68 15-38Q36-40 35-21Q53-17 50 0Z"
              fill="#0d2930"
            />
            <path
              d="M-45-16Q-33-26-24-14Q-39-33-13-31Q1-60 19-32Q27-35 34-24L13-27Q-1-36-12-20Q-21-24-30-11Z"
              fill="#398065"
            />
            <path d="M-27-7-33-15-22-10-19-21-17-9ZM10-16 9-26 15-20 26-22 17-14Z" fill="#63a872" />
          </g>
        )}
        {garden && (
          <g id={id + "-blossoms"}>
            <path
              d="M-56 7Q-74-20-48-28Q-44-58-14-50Q4-71 24-47Q51-51 49-28Q78-12 53 10Q56 29 31 25Q13 49-5 29Q-21 42-40 25Q-60 27-56 7Z"
              fill="#732956"
            />
            <path
              d="M-55-3Q-66-25-35-24Q-37-56-9-45Q12-65 27-36Q55-50 46-20Q67-9 47 3Q32-11 24 9Q13-6-2 13Q-16-8-29 8Q-38-12-55-3Z"
              fill="#cc5d85"
            />
            <path
              d="M-49-15Q-42-24-29-22Q-33-48-10-40Q4-60 20-37L11-30Q0-40-11-24Q-25-31-25-15ZM22-20Q35-43 44-24L38-18Z"
              fill="#ffaaa3"
            />
            <path
              d="M-34-15h5M-15 13h4M-12-34h5M10-16h4M40-7h6M34 12h4"
              stroke="#ffdcc3"
              strokeWidth="4"
            />
          </g>
        )}
        {tavern && (
          <g id={id + "-window"}>
            <path
              d="M-36 0V-65Q-36-91 0-107Q36-91 36-65V0Z"
              stroke="#241421"
              strokeWidth="10"
              fill={paint("glass")}
            />
            <path
              d="M-34-30 12-85M-34-58 0-97M-13-2 34-58M11-1 34-28M-34-25-12 0M-34-54 11 0M-27-78 33-10M0-99 35-56"
              stroke="#a64d2c"
              strokeWidth="2"
            />
            <path d="M0-101V0M-35-51H35M-44 0H44" fill="none" stroke="#44202a" strokeWidth="6" />
            <path
              d="M-32-3V-65Q-30-88 0-102Q30-88 32-65V-3"
              stroke="#ffe29c"
              strokeWidth="3"
              fill="none"
            />
            <ellipse rx="69" ry="78" cy="-53" fill={paint("firelight")} opacity=".38" />
          </g>
        )}
        {tavern && (
          <g id={id + "-bottle"}>
            <path
              d="M-3-26H3V-18L7-13V0H-7V-13L-3-18Z"
              fill="currentColor"
              stroke="#231827"
              strokeWidth="2"
            />
            <path d="M-4-26H4M-5-9H5" stroke="#deb06a" strokeWidth="4" />
            <path d="M-3-14V-5" stroke="#ffe295" strokeWidth="2" />
          </g>
        )}
        {(court || ruins) && (
          <g id={id + "-pillar"}>
            <path
              d="M-24 0V-10H-17V-126H-25V-141H25V-126H17V-10H24V0Z"
              fill={ruins ? "#385365" : "#5e4255"}
              stroke="#10182c"
              strokeWidth="3"
            />
            <path d="M-12-10V-125H0V-10Z" fill={ruins ? "#638382" : "#bd7d63"} />
            <path
              d="M-15-10V-124M3-13V-118M-19-131H19M-19-8H19"
              stroke={ruins ? "#a9aba1" : "#ffcf82"}
              strokeWidth="3"
            />
          </g>
        )}
      </defs>

      {!tavern && (
        <>
          <path d="M0 0H720V234H0Z" fill={paint("sky")} />
          <circle cx={moon} cy="90" r="118" fill={paint("moonlight")} opacity=".62" />
          <circle cx={moon} cy="90" r={garden ? 42 : 30} fill={ruins ? "#ddffed" : "#fff1bf"} />
          <circle
            cx={moon}
            cy="90"
            r={garden ? 51 : 38}
            fill="none"
            stroke="#ffdfa2"
            opacity=".66"
          />
          {Array.from({ length: 34 }, (_, i) => (
            <circle
              key={i}
              cx={(i * 83) % 716}
              cy={9 + ((i * 47) % 103)}
              r={i % 3 ? 1 : 1.6}
              fill="#fff5cb"
            />
          ))}
          {[
            [95, 33],
            [193, 60],
            [303, 39],
            [436, 79],
            [533, 33],
            [603, 82],
          ].map(([x, y]) => (
            <use key={x} href={link("spark")} x={x} y={y} />
          ))}
          <path
            d="M0 98 85 48 183 122 254 88 348 150 427 121 479 128 556 56 646 110 720 42V200H0Z"
            fill={quay ? "#813b4d" : "#28375b"}
          />
          <path
            d="M0 126 81 105 185 149 248 133 340 168 423 159 512 124 569 134 688 78 720 96V213H0Z"
            fill="#172741"
          />
          {!(wilds || ruins) && (
            <g>
              <path
                d="M15 182V161H106V146H152V135H171V151H200V154H243V143H255V124L265 98 276 124V151H286V161H306V171H386V161H421V145H435V107L445 83 457 107V152H470V134L481 114 492 134V158H555V137H596V157H704V188H15Z"
                fill="#172039"
              />
              <path
                d="M237 144 253 131 264 144M251 124 265 96 279 124M432 107 445 81 460 107M465 134 481 111 496 134"
                fill={paint("brass")}
              />
              <path
                d="M261 130V141M269 130V141M439 114V126M449 115V126M477 141V149M484 141V149M132 158H161M216 165H289M412 167H526"
                stroke="#ffce73"
                strokeWidth="3"
                strokeDasharray="5 5"
              />
            </g>
          )}
          <path d="M0 181H720V235H0Z" fill={paint("water")} />
          <path d="M0 181H720V235H0Z" fill={paint("ripples")} />
          <g transform={`translate(${moon} 182)`}>
            <path
              className={styles.glitter}
              d="M-30 2H27M-21 7H38M-9 12H20M-27 18H9M-12 24H29M-18 31H5M6 38H19"
              stroke="#ffd888"
              strokeWidth="3"
            />
          </g>
        </>
      )}

      {tavern && (
        <>
          <path d="M0 0H720V237H0Z" fill="#271620" />
          <path d="M0 36H720V220H0Z" fill={paint("brick")} opacity=".61" />
          <path
            d="M26 0V201M194 0V205M325 0V210M461 0V214M674 0V214M0 30H720M22 88 103 21M257 30 327 90M453 76 511 34M683 87 628 22"
            stroke="#271522"
            strokeWidth="20"
          />
          <path
            d="M36 54V185M204 52V168M335 42V193M470 48V226M665 60V212M0 40H720"
            stroke="#c27d48"
            strokeWidth="3"
          />
          <use href={link("window")} x="112" y="166" />
          <use href={link("window")} x="394" y="173" />
          <path d="M207 61H311V150H207Z" fill="#261522" stroke="#a15b39" strokeWidth="5" />
          {[99, 146].map((y) => (
            <g key={y}>
              <path d={`M201 ${y}H318`} stroke="#cf7d46" strokeWidth="6" />
              {["#407766", "#86343a", "#4a81a1", "#b3662a", "#307560"].map((color, i) => (
                <use
                  key={color}
                  href={link("bottle")}
                  color={color}
                  transform={`translate(${221 + i * 19} ${y - 3}) scale(.95 ${(y + i) % 2 ? 1.15 : 0.83})`}
                />
              ))}
            </g>
          ))}
          <path d="M0 169H344V228H0Z" fill="#5c2b26" stroke="#271421" strokeWidth="5" />
          <path d="M33 184H315V216H33Z" fill="#8a432d" stroke="#ad6234" strokeWidth="3" />
          <path
            d="M50 185V218M121 185V218M193 185V218M266 185V218"
            stroke="#452023"
            strokeWidth="7"
          />
          <path d="M0 169H351M0 222H344" stroke="#30131b" strokeWidth="11" />
          <path d="M0 164H351M1 219H337" stroke="#eea858" strokeWidth="4" />
          <use href={link("bottle")} x="152" y="162" color="#337162" />
          <use href={link("bottle")} x="168" y="161" color="#bc5641" />
          <path
            d="M74 145H103L98 162H78ZM279 149H304L299 162H284Z"
            fill="#d58d47"
            stroke="#341923"
            strokeWidth="2"
          />
          <path d="M75 145H100M281 149H302" stroke="#ffebb6" strokeWidth="5" />
          <path
            d="M486 36H648V121L680 149V223H451V149L486 121Z"
            fill={paint("brick")}
            stroke="#321822"
            strokeWidth="7"
          />
          <path
            d="M491 219V173A74 58 0 0 1 639 173V219Z"
            fill="#250f1a"
            stroke="#d57c49"
            strokeWidth="7"
          />
          <path d="M453 109H674M473 219H658" stroke="#271924" strokeWidth="16" />
          <path d="M451 101H672M467 213H660" stroke="#ec9656" strokeWidth="5" />
          <circle cx="566" cy="70" r="23" stroke={paint("brass")} strokeWidth="5" fill="#602c30" />
          <use href={link("spark")} transform="translate(566 70) scale(2.4)" />
          <use href={link("fire")} transform="translate(565 204) scale(1.35 1.18)" />
          <path
            d="M37 6Q160 108 336 21Q429 74 515 17"
            stroke="#171327"
            strokeWidth="4"
            fill="none"
          />
          {[
            [67, 74],
            [183, 89],
            [333, 48],
            [457, 89],
            [664, 66],
          ].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} 0V${y - 16}`} stroke="#3d2325" strokeWidth="3" />
              <use href={link("lamp")} x={x} y={y} />
            </g>
          ))}
          <path
            d="M100 188H144M186 188H246M259 188H299"
            stroke="#f1bf74"
            strokeWidth="3"
            opacity=".35"
          />
          <path d="M0 0H720V10L653 14Q599 38 572 14L343 8 130 20 0 13Z" fill="#1e1320" />
        </>
      )}

      {garden && (
        <>
          <path
            d="M-15 239 58 150Q84 102 49 50L23 29 90 41 109 103 153 59 208 11 209 30 154 93 99 133 81 200 91 237ZM718 243 650 179 610 90 527 45 581 44 630 74 658 0H711L668 91 676 144 720 181Z"
            fill="#2f1c36"
          />
          <path
            d="M45 211 82 156 95 96 80 54M96 132 152 81M674 182 624 86 568 54"
            stroke="#9a5261"
            strokeWidth="6"
            fill="none"
          />
          {[
            [42, 64, 1.34],
            [114, 41, 1.1],
            [192, 29, 1.3],
            [9, 124, 0.81],
            [554, 38, 1.4],
            [640, 51, 1.23],
            [705, 39, 1.32],
            [710, 115, 0.85],
          ].map(([x, y, s]) => (
            <use key={x} href={link("blossoms")} transform={`translate(${x} ${y}) scale(${s})`} />
          ))}
          <path
            d="M272 229V117A88 88 0 0 1 448 117V229"
            fill="none"
            stroke="#261f36"
            strokeWidth="21"
          />
          {[80, 96].map((r) => (
            <path
              key={r}
              d={`M${360 - r} 230V117a${r} ${r} 0 0 1 ${2 * r} 0V230`}
              fill="none"
              stroke="#fbc777"
              strokeWidth="3"
            />
          ))}
          <path
            d="M257 120H287M433 120H463M257 208H287M433 208H463M257 222H287M433 222H463"
            stroke={paint("brass")}
            strokeWidth="8"
          />
          {[
            [265, 99, 0.4],
            [293, 58, 0.52],
            [320, 33, 0.42],
            [403, 38, 0.42],
            [446, 81, 0.66],
            [457, 122, 0.4],
          ].map(([x, y, s]) => (
            <use key={x} href={link("blossoms")} transform={`translate(${x} ${y}) scale(${s})`} />
          ))}
          <use href={link("spark")} transform="translate(360 29) scale(2.1)" />
          <path
            d="M163 32Q196 124 276 94M444 91Q555 114 555 33"
            fill="none"
            stroke="#c6986a"
            strokeWidth="2"
          />
          {[
            [134, 110],
            [189, 147],
            [305, 120],
            [415, 120],
            [540, 144],
            [596, 103],
          ].map(([x, y]) => (
            <g key={x}>
              <path d={`M${x} ${y - 63}V${y - 14}`} stroke="#c6986a" strokeWidth="1.8" />
              <use href={link("lamp")} x={x} y={y} />
            </g>
          ))}
        </>
      )}

      {quay && (
        <>
          <path
            d="M-12 204Q54 216 185 194L162 224H-12Z"
            fill="#482330"
            stroke="#f2be6a"
            strokeWidth="3"
          />
          <path d="M92 201V30M24 118H161M102 53 177 197" stroke="#422038" strokeWidth="4" />
          <path
            d="M89 49Q31 116 6 173Q46 161 89 183ZM99 79Q140 112 166 170Q134 155 99 174Z"
            fill="#ffd59b"
            stroke="#965044"
            strokeWidth="3"
          />
          <path d="M91 31Q117 18 140 34Q125 32 101 45Z" fill="#e64830" />
          <path d="M495 194 531 160 589 166 625 152 720 144V212Z" fill="#152537" />
          <path d="M542 168 558 57H591L602 168Z" fill="#e0ad74" stroke="#47263b" strokeWidth="3" />
          <path d="M552 91H593L596 115H549ZM555 55V32L575 12 595 33V55Z" fill="#9c3c34" />
          <path d="M560 38H589V53H560Z" fill="#fff399" />
          <path d="M557 36 341 30 341 103 557 48Z" fill="#ffd770" opacity=".24" />
          <circle cx="576" cy="45" r="64" fill={paint("firelight")} />
          <path d="M618 155V117H721V148H647Z" fill="#793744" />
          <path d="M607 119 633 83H704L733 119Z" fill={paint("brass")} />
          <path
            d="M632 135H715"
            stroke="#ffe192"
            strokeWidth="13"
            strokeLinecap="butt"
            strokeDasharray="8 12"
          />
          <path
            d="M270 58q9-4 15 4 6-8 14-5m21 15q7-6 14 2 8-12 18-7M246 68q6-2 9 3 5-5 11-4"
            stroke="#45304a"
            fill="none"
            strokeWidth="2.7"
          />
          <path
            d="M0 203Q124 235 193 205Q368 242 527 206Q621 233 720 207"
            stroke="#472436"
            fill="none"
            strokeWidth="5"
          />
          {[49, 193, 527, 657].map((x) => (
            <g key={x}>
              <path d={`M${x} 227V191`} stroke="#211b30" strokeWidth="11" />
              <use href={link("lamp")} x={x} y="174" />
            </g>
          ))}
        </>
      )}

      {court && (
        <>
          <path
            d="M0 0H720V230H614V95Q548-4 482 95V222H456V111Q360-51 264 111V222H238V95Q172-4 106 95V230H0Z"
            fill="#271f38"
          />
          <path
            d="M106 164V95Q172-4 238 95M264 184V111Q360-51 456 111V184M482 189V95Q548-4 614 95V178"
            stroke={paint("brass")}
            strokeWidth="5"
            fill="none"
          />
          {[89, 251, 469, 631].map((x) => (
            <use key={x} href={link("pillar")} transform={`translate(${x} 229) scale(1.17)`} />
          ))}
          {[29, 691].map((x) => (
            <g key={x} transform={`translate(${x} 0)`}>
              <path
                d="M-27 0H27V154L0 184-27 154Z"
                fill="#8c2f48"
                stroke="#fec981"
                strokeWidth="3"
              />
              <use href={link("spark")} transform="translate(0 102) scale(2.8)" />
            </g>
          ))}
          <path
            d="M305 226V214H318V202H330V149L318 129 345 137 360 114 375 137 402 129 390 149V202H403V214H415V226Z"
            fill="#5f2539"
            stroke={paint("brass")}
            strokeWidth="5"
          />
          <path
            d="M342 192V149Q360 134 378 149V192ZM318 204H402M306 215H414"
            fill="#c2554c"
            stroke="#f1bc76"
            strokeWidth="3"
          />
          {[139, 581].map((x) => (
            <g key={x}>
              <path d={`M${x} 0V94`} stroke="#f2b05b" strokeWidth="3" />
              <use href={link("lamp")} transform={`translate(${x} 110) scale(1.6)`} />
            </g>
          ))}
        </>
      )}

      {tower && (
        <>
          <path
            d="M0 0H300Q112 12 108 212L0 224ZM720 0H420Q608 12 612 212L720 224Z"
            fill="#341f31"
          />
          <path
            d="M116 207Q112 0 360-10Q608 0 604 207M53 206Q39 0 255-8M666 206Q668 0 465-8"
            stroke={paint("brass")}
            strokeWidth="8"
            fill="none"
          />
          <path d="M0 207H720V231H0Z" fill={paint("brick")} />
          <path d="M0 203H720" stroke="#c28251" strokeWidth="7" />
          <g transform="translate(360 111)" fill="none">
            <path d="M-91 0A91 91 0 0 0 91 0M0 88V118" stroke={paint("brass")} strokeWidth="12" />
            <circle r="79" stroke="#301d31" strokeWidth="16" />
            <circle
              r="79"
              stroke="#ffe197"
              strokeWidth="9"
              strokeLinecap="butt"
              strokeDasharray="2 8.34"
            />
            <circle r="70" stroke="#d79051" strokeWidth="3" />
            <ellipse
              rx="108"
              ry="31"
              transform="rotate(-28)"
              stroke={paint("brass")}
              strokeWidth="6"
            />
            <ellipse rx="47" ry="70" transform="rotate(33)" stroke="#ffd997" strokeWidth="3" />
            <path d="M-96 0H96M0-80V78" stroke="#d49b58" strokeWidth="4" />
            <circle r="31" fill="#164a61" stroke={paint("brass")} strokeWidth="7" />
            <path d="M0-25 19-4 0 24-19-4Z" fill="#6ff7f7" stroke="#fffeda" strokeWidth="3" />
            <use href={link("spark")} transform="scale(1.6)" />
          </g>
          <path
            d="M68 224 114 133 155 222M115 133V221"
            fill="none"
            stroke="#6f3d34"
            strokeWidth="9"
          />
          <g transform="translate(114 131) rotate(-33)">
            <path
              d="M-48-7H6V-14H87V14H6V7H-48Z"
              fill={paint("brass")}
              stroke="#2e1b24"
              strokeWidth="3"
            />
            <ellipse cx="88" rx="5" ry="13" fill="#86e0ff" />
          </g>
        </>
      )}

      {(wilds || ruins) && (
        <>
          {[4, 53, 98, 127, 165, 218, 264, 468, 520, 573, 622, 660, 701].map((x, i) => (
            <use
              key={x}
              href={link("pine")}
              transform={`translate(${x} ${188 + (i % 3) * 18}) scale(${0.7 + ((i * 5) % 7) / 10})`}
            />
          ))}
          <path
            d="M0 205 116 153 235 172 251 196 296 209 266 224 0 235ZM446 214 553 165 682 186 720 249 490 233Z"
            fill="#17323b"
          />
          <path
            d="M0 0H76L38 111 92 71 128 50 88 107 55 128 66 203 108 237H0ZM720 0H661L682 67 578 12 626 69 666 103 631 212 594 233H720Z"
            fill="#111829"
          />
          <path
            d="M36 217 14 130 50 10M616 54 677 84 657 206"
            fill="none"
            stroke="#2e4550"
            strokeWidth="10"
          />
          {wilds ? (
            <>
              <path d="M0 150 84 156 227 146 304 193 227 215 72 224 0 216Z" fill="#17343c" />
              <path
                d="M0 172 70 148 124 165 217 184 242 190 227 194 171 198 66 209 0 195Z"
                fill="#285768"
              />
              <path d="M91 114 145 61 181 100 240 114 271 155 290 186H75Z" fill="#1e394d" />
              <path
                d="M164 96 211 110 203 126 215 148 208 164 221 187H162L173 147 164 115Z"
                fill="#4da2b3"
              />
              <path
                d="M173 101 179 140 171 183M197 114 191 178M166 179l44 10M159 188h66"
                fill="none"
                stroke="#a1e8dd"
                strokeWidth="4"
              />
              <path d="M443 213 513 179 644 177 716 227H437Z" fill="#172834" />
              <path d="M470 194 555 91 626 191Z" fill="#eb974d" stroke="#583138" strokeWidth="3" />
              <path d="M551 107 510 194H578Z" fill="#8d4329" />
              <use href={link("lamp")} x="568" y="173" />
            </>
          ) : (
            <>
              <path
                d="M250 219V123H237L253 76 301 37 340 29 332 62 300 84 284 133V217ZM395 74 411 36 476 88 468 118V222H437V129L417 91Z"
                fill={paint("brick")}
                stroke="#718789"
                strokeWidth="4"
              />
              <path
                d="M245 104 263 73 296 46 333 43M408 48 457 81"
                stroke="#45835f"
                strokeWidth="13"
              />
              <path d="M277 69V114M291 61V97M456 86V151" stroke="#69a16b" strokeWidth="5" />
              <use href={link("pillar")} transform="translate(135 216) rotate(-14)" />
              <use href={link("pillar")} transform="translate(584 218) rotate(12) scale(1.2)" />
              <path
                d="M311 225H404L398 207 377 204V188H336V206H322Z"
                fill={paint("brick")}
                stroke="#678d86"
                strokeWidth="2"
              />
              <circle cx="356" cy="148" r="56" fill={paint("moonlight")} />
              <path
                d="M356 114 377 148 356 177 335 148Z"
                fill="#40d6bf"
                stroke="#bef5d5"
                strokeWidth="3"
              />
              <path d="M356 114V177L335 148Z" fill="#0e7b81" />
            </>
          )}
        </>
      )}

      {/* The apron recedes towards the horizon; the outer wings frame it. */}
      <path d="M0 224H720V330H0Z" fill={paint("floor")} />
      {!(wilds || ruins) ? (
        <g opacity=".55" fill="none">
          <path d="M0 233H720M0 253H720M0 284H720M0 324H720" stroke="#1d1221" strokeWidth="4" />
          <path
            d="M0 236H720M0 256H720M0 287H720M0 327H720"
            stroke={warm ? "#e58b4c" : "#b3abb9"}
          />
          {Array.from({ length: 11 }, (_, i) => (
            <path
              key={i}
              d={`M${i * 72} 224  ${360 + (i - 5) * 144} 330`}
              stroke="#171324"
              strokeWidth="3"
            />
          ))}
        </g>
      ) : (
        <>
          <path
            d="M289 221Q333 244 298 249L49 283 78 312 273 320 437 308 591 317 701 298 583 257 421 243 393 221Z"
            fill={wilds ? "#836749" : "#405663"}
          />
          <path
            d="M108 283H161M172 295H285M286 261H332M469 262H524M511 298H553"
            stroke="#b7966a"
            strokeWidth="5"
            opacity=".45"
          />
        </>
      )}
      {(tavern || court) && (
        <>
          <path d="M266 230H454L547 330H173Z" fill={court ? "#8a2b47" : "#693037"} />
          <path
            d="M206 330 274 237H446L516 330M228 330 280 241H440L493 330"
            stroke="#ca7948"
            strokeWidth="3"
            fill="none"
          />
          <path
            d="M360 246 420 272 360 303 300 272ZM360 259 390 272 360 289 330 272Z"
            fill="none"
            stroke="#df955c"
            strokeWidth="3"
          />
        </>
      )}
      {wilds && <use href={link("fire")} transform="translate(360 237) scale(.77)" />}
      {tavern && (
        <ellipse cx="564" cy="226" rx="167" ry="78" fill={paint("firelight")} opacity=".53" />
      )}
      {[216, 504].map((x) => (
        <ellipse
          key={x}
          cx={x}
          cy="280"
          rx="101"
          ry="38"
          fill={paint(warm ? "firelight" : "moonlight")}
          opacity=".45"
        />
      ))}

      {(garden || wilds || ruins) && (
        <>
          {[
            [18, 247, 1.55],
            [111, 237, 1.36],
            [643, 237, 1.14],
            [700, 256, 1.76],
            [30, 337, 1.95],
            [126, 346, 1.2],
            [653, 338, 1.29],
            [716, 347, 1.9],
          ].map(([x, y, s]) => (
            <use key={x} href={link("shrub")} transform={`translate(${x} ${y}) scale(${s})`} />
          ))}
          {garden && (
            <>
              <use href={link("blossoms")} transform="translate(30 308) scale(.68)" />
              <use href={link("blossoms")} transform="translate(678 323) scale(.88)" />
              <g className={styles.petals} fill="#ffd3bc">
                {Array.from({ length: 34 }, (_, i) => (
                  <path key={i} d={`M${(i * 169) % 704} ${67 + ((i * 83) % 233)}q8-7 7-1t-7 1Z`} />
                ))}
              </g>
            </>
          )}
          <g className={styles.glitter}>
            {[76, 123, 152, 260, 296, 405, 468, 557, 616, 673].map((x, i) => (
              <g key={x} transform={`translate(${x} ${167 + ((i * 29) % 104)})`}>
                <circle r="13" fill={paint("firelight")} />
                <circle r="2.5" fill="#fff3ad" />
              </g>
            ))}
          </g>
        </>
      )}
      {(warm || tower) && (
        <>
          <path
            d="M592 333Q580 283 597 238H686Q704 285 692 333Z"
            fill="#773a2c"
            stroke="#221528"
            strokeWidth="4"
          />
          <path
            d="M614 249Q599 292 610 330M645 249V330M671 249Q684 292 676 330"
            stroke="#48212a"
            fill="none"
            strokeWidth="4"
          />
          <path
            d="M593 260Q638 275 692 260M589 308Q641 324 700 308"
            fill="none"
            stroke="#182339"
            strokeWidth="8"
          />
          <ellipse
            cx="642"
            cy="239"
            rx="47"
            ry="11"
            fill="#64302c"
            stroke="#cd8050"
            strokeWidth="4"
          />
          <use href={link("lamp")} transform="translate(637 214) scale(1.44)" />
        </>
      )}
      {tavern && (
        <>
          <path d="M0 274H141L101 338H0Z" fill="#2b1421" />
          <ellipse
            cx="37"
            cy="278"
            rx="127"
            ry="35"
            fill="#452022"
            stroke="#181222"
            strokeWidth="5"
          />
          <ellipse
            cx="37"
            cy="268"
            rx="127"
            ry="33"
            fill="#a15030"
            stroke="#ce8042"
            strokeWidth="3"
          />
          <path
            d="M76 241Q105 226 104 249Q101 261 78 255"
            stroke="#dda45b"
            strokeWidth="6"
            fill="none"
          />
          <path d="M48 231H84V268H48Z" fill="#6a3227" stroke="#e3995b" strokeWidth="4" />
          <path
            d="M48 232Q62 219 70 227Q84 224 85 234Q70 228 68 247"
            stroke="#fff2c0"
            strokeWidth="6"
            fill="none"
          />
          <use href={link("lamp")} transform="translate(118 247) scale(1.25)" />
        </>
      )}
      <path d="M0 0H720V330H0Z" fill={paint("shade")} />
    </svg>
  )
}
