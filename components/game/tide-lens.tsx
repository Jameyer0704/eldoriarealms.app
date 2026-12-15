import { useId } from "react"
import styles from "./tide-lens.module.css"

export function TideLens({ relic }: { relic: "glass" | "seal" }) {
  const id = useId()
  const paint = (name: string) => `url(#${id}-${name})`
  const glass = relic === "glass"
  const light = glass ? "#88faff" : "#ffc45e"

  return (
    <svg
      viewBox="0 0 720 200"
      className={styles.lens}
      role="img"
      aria-labelledby={`${id}-title`}
      focusable="false"
      strokeLinejoin="round"
    >
      <title id={`${id}-title`}>
        {glass
          ? "At the Tide Observatory, blue Wakeglass shines inside a brass astrolabe beneath two moons."
          : "The amber Seal of the Ninth Bell lights the calibration ring of the Tide Observatory’s moonlit astrolabe."}
      </title>
      <defs>
        <radialGradient id={`${id}-sky`} cx=".57" cy=".42" r=".56">
          <stop stopColor="#f4c982" />
          <stop offset=".24" stopColor="#82635a" />
          <stop offset=".55" stopColor="#294561" />
          <stop offset="1" stopColor="#081929" />
        </radialGradient>
        <linearGradient id={`${id}-brass`} x2=".85" y2=".56">
          <stop stopColor="#835331" />
          <stop offset=".24" stopColor="#fff0b0" />
          <stop offset=".56" stopColor="#bb7136" />
          <stop offset=".87" stopColor="#ffe19a" />
          <stop offset="1" stopColor="#a65a2b" />
        </linearGradient>
        <linearGradient id={`${id}-sea`} x2="0" y2="1">
          <stop stopColor="#357581" />
          <stop offset="1" stopColor="#081929" />
        </linearGradient>
        <radialGradient id={`${id}-flare`}>
          <stop stopColor={light} />
          <stop offset="1" stopColor={light} stopOpacity="0" />
        </radialGradient>
        <path id={`${id}-star`} d="M0-9 2-2 8 0 2 2 0 9-2 2-8 0-2-2Z" fill="#ffedbe" />
        <g id={`${id}-arch`}>
          <path d="M0 0H195Q91 17 75 105V171H98V189H262L281 200H0Z" fill="#061321" />
          <path d="M148 0Q62 29 62 105V171H47V97Q47 38 106 0" fill="#172e42" />
          <path d="M180 0Q73 25 73 104V171M120 0Q51 38 51 96V171M23 171H95M44 179H86M0 189H262" fill="none" stroke="#c59150" strokeWidth="2" />
          <path d="M76 77 82 109 76 126 70 109Z" fill="#f6c173" />
          <path d="M223 200V188H241L262 97H284V111H272L285 188H310V200" fill="#0a1825" stroke={paint("brass")} strokeWidth="3" />
          <circle cx="266" cy="100" r="9" fill="#b6743d" stroke="#ffe1a3" strokeWidth="3" />
        </g>
      </defs>

      <path fill={paint("sky")} d="M0 0H720V200H0Z" />
      <circle cx="413" cy="73" r="59" fill="#ffebbc" />
      <g fill="none" stroke="#ffdea0" opacity=".58">
        <circle cx="413" cy="73" r="66" />
        <circle cx="413" cy="73" r="91" />
        <path d="M95 61Q290-80 612 78M87 122Q348-92 648 104" strokeDasharray="3 6" />
      </g>
      {glass && <circle cx="288" cy="51" r="23" fill="#bcf6ff" />}
      <path d="M90 78H278L242 74Q215 47 175 67Q162 60 144 73ZM423 63H649L616 53Q587 33 543 51L523 50Q511 50 503 56Z" fill="#152942" opacity=".68" />
      {[[126, 47], [197, 23], [241, 90], [324, 16], [495, 90], [543, 27], [601, 80]].map(([x, y]) => (
        <use key={x} href={`#${id}-star`} x={x} y={y} />
      ))}
      <path d="M0 91 123 77 186 116 228 100 292 127 389 116 454 122 499 92 547 116 612 75 720 104V147H0Z" fill="#1c3446" />
      <path d="M0 101 110 110 215 133 305 120 515 132 633 99 720 129V151H0Z" fill="#0c2130" />
      <path d="M0 140H720V200H0Z" fill={paint("sea")} />
      <g fill="none" stroke="#a8ecda" strokeWidth="1.6">
        <path d="M48 147Q116 135 185 150T358 148 524 146 674 142M44 171Q117 167 156 174T302 165 512 168 665 159" opacity=".57" />
        <path className={styles.tide} d="M82 163Q101 155 182 161T327 155 486 154 650 150M110 184H155M164 183H219M475 175H518M538 179H579M605 173H631" />
      </g>
      {!glass && (
        <g fill="#ffe7ac">
          <path d="M126 127H232V139H126ZM489 127H595V139H489Z" fill="#101923" />
          {Array.from({ length: 12 }, (_, n) => (
            <circle key={n} cx={(n < 6 ? 134 : 497) + (n % 6) * 18} cy="129" r="3" />
          ))}
        </g>
      )}
      <use href={`#${id}-arch`} />
      <use href={`#${id}-arch`} transform="translate(720 0) scale(-1 1)" />

      <g transform="translate(360 100)">
        <g fill="none" stroke={paint("brass")}>
          <path d="M-96 0A96 96 0 0 0 96 0M0 74V103" strokeWidth="9" />
          <circle r="79" strokeWidth="18" stroke="#132235" />
          <circle r="87" strokeWidth="4" />
          <circle r="71" strokeWidth="3" />
          <circle r="80" stroke="#ffdba0" strokeDasharray="1.5 5.481" strokeWidth="6" />
          <circle r="79" stroke={glass ? "#ffde9e" : "#fff3bc"} strokeDasharray="3 38.364" strokeWidth="12" />
          <ellipse rx="99" ry="35" transform="rotate(-27)" strokeWidth="4" />
          <ellipse rx="45" ry="69" transform="rotate(37)" strokeWidth="2" />
          <path d="M-92 0H92M0-86V72" strokeWidth="4" />
          <path d="M-48-48 48 48M48-48-48 48" strokeWidth="2" />
        </g>
        <path d="M0-96 8-80 0-58-8-80Z" fill="#ffe9a7" stroke="#744014" strokeWidth="2" />
        <circle r="62" fill={paint("flare")} className={styles.glow} />
        <circle r="36" fill="#0a2033" stroke={paint("brass")} strokeWidth="6" />
        {glass ? (
          <g stroke="#cbffff" strokeWidth="1.8">
            <path d="M0-31 24-11 21 12 0 31-21 12-24-11Z" fill="#188aaa" />
            <path d="M0-31-11-6 0 31 11-6Z" fill="#95f9ff" />
            <path d="M-24-11-11-6 11-6 24-11 0-31Z" fill="#dcffff" fillOpacity=".55" />
            <path d="M-21 12-11-6M21 12 11-6" />
          </g>
        ) : (
          <g>
            <circle r="29" fill="#aa4c19" stroke="#fcab40" strokeWidth="5" />
            <circle r="25" fill="none" strokeDasharray="4 13.453" strokeWidth="3" stroke="#ffe598" />
            <path d="M-17 10C-6 3-17-15 0-15S6 3 17 10ZM-5 13Q0 23 5 13Z" fill="#ffe99e" />
            <circle cy="-17" r="3" fill="#ffdc7f" />
          </g>
        )}
        <use href={`#${id}-star`} x="26" y="-23" />
      </g>
    </svg>
  )
}
