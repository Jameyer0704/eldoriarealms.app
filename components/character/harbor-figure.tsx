import { useId } from "react"
import { harborPalette } from "@/lib/game/harbor-palette"

// Small, curved map miniatures, drawn with their feet at the origin.
const cast: Record<string, string> = {
  ysra: "200011001211", orren: "031120202003", mara: "332232131222",
}

export function HarborFigure({ look, ancestry, companion }: {
  look?: string
  ancestry?: string
  companion?: string
}) {
  const shade = useId()
  const first = companion?.trim().toLowerCase().split(/[^a-z]/)[0]
  if (first === "ashfang" || companion?.trim().toLowerCase() === "companion_wolf") return (
    <g fill="#8294b0" stroke="#18243d" strokeWidth="2" strokeLinejoin="round">
      <path d="M-8-22Q-28-34-33-12Q-23-18-9-6Z" />
      <path d="M-13-25Q-20-9-14 0H-6L-3-12 2 0H10L13-28Z"/>
      <path d="M-16-32L-16-50-5-41H6L15-50 17-30 0-17Z"/>
      <path d="M-12-30L0-34 12-30 0-19Z" fill="#edf0e2"/>
      <path d="M-4-31H4L0-27Z" fill="#18243d"/>
      <path d="M-11-36L-6-34M11-36L6-34" stroke="#ffdb88"/>
    </g>
  )
  const { ink, details: d } = harborPalette(first && Object.hasOwn(cast, first) ? cast[first] : look)
  const [,,,build, hair, eyes,, nose, mark, brow,, ornament] = d
  const height = build === 3 ? .91 : 1
  const width = [1, .87, 1.13, 1][build]
  const ears = !companion && (ancestry === "high-elf" || ancestry === "fae" || ancestry === "half-vampire")
  const horns = !companion && ancestry === "tiefling"
  const gold = "#c49b62"
  const pigment = (name: string) => `url(#${shade}-${name})`
  return (
    <g stroke="#34252a" strokeWidth=".85" strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${shade}-cloth`} x2="80%" y2="90%">
          <stop stopColor={ink["*"]} stopOpacity=".86" />
          <stop offset=".36" stopColor={ink.C} />
          <stop offset="1" stopColor={ink.c} />
        </linearGradient>
        <linearGradient id={`${shade}-fold`} x2="100%" y2="70%">
          <stop stopColor={ink.c} /><stop offset=".46" stopColor={ink.C} /><stop offset="1" stopColor="#302332" />
        </linearGradient>
        <radialGradient id={`${shade}-skin`} cx="34%" cy="25%" r="80%">
          <stop stopColor={ink["+"]} /><stop offset=".57" stopColor={ink.S} /><stop offset="1" stopColor={ink.s} />
        </radialGradient>
        <linearGradient id={`${shade}-hair`} x2="100%" y2="90%">
          <stop stopColor={ink["^"]} /><stop offset=".4" stopColor={ink.H} /><stop offset="1" stopColor={ink.h} />
        </linearGradient>
      </defs>
      <ellipse cy="1" rx="18" ry="4" fill="#11142b" opacity=".5" stroke="none" />
      <g transform={`scale(1 ${height})`}>
        <g transform={`scale(${width} 1)`}>
          <path fill="#33253c" d="M-10-22h20L9-5Q16-3 13 0H3L0-17-3 0h-11q-1-4 5-5Z" />
          <path fill={pigment("fold")} d="M-9-47Q-18-41-20-21L-26-8Q-9-3 2-11L20-6Q14-27 11-43Z" />
          <path fill={pigment("cloth")} d="M-10-45Q-18-42-17-24L-11-23-9-34-15-11Q0-7 15-11L9-34 12-23 18-24Q17-44 8-45Z" />
          <path fill={ink["*"]} stroke={gold} strokeWidth="1" d="M-9-43 0-31 9-43 2-28 6-11H-4L-2-28Z" />
          <path fill="#643749" strokeWidth="1" d="M-11-28Q0-25 11-28V-24Q0-21-11-24Z" />
          <path fill={gold} d="M0-30 4-26 0-22-4-26Z" />
          <path fill={pigment("cloth")} stroke={gold} d="M-16-40Q-6-51 12-42L16-36Q5-31-16-40Z" />
          <path fill="none" opacity=".43" stroke={gold} strokeWidth=".68" d="M-12-39q-10 13-6 29m30-29q10 13 6 29M-6-24q-2 7-2 13m13-13q2 7 3 13" />
          {first === "mara" && <path fill="#e9d0a6" stroke={gold} opacity=".95" d="M-8-30Q0-27 8-30l4 19Q0-7-12-11Z" />}
          {first === "orren" && (
            <g data-costume="compass" transform="translate(13 -24)" fill="#173e45" stroke={gold}>
              <circle r="5.3" /><circle r="3.5" fill="none" />
              <path d="m1-4 1 4-3 4-1-4Z" fill="#f6dfa6" />
            </g>
          )}
          {first === "mara" && (
            <g data-costume="bell" transform="translate(12 -21)" fill={gold}>
              <path d="M-4 2Q-2 0-2-4q2-4 4 0q0 4 2 6Z" /><circle cy="3.5" r="1.2" />
            </g>
          )}
          <path fill={pigment("skin")} d="M-17-24q-3 8 4 6l2-5Zm29 1q2 9 6 4v-5Z" />
        </g>
        <g transform="translate(0 -56) scale(.82 .94)">
          <path fill={pigment("hair")} d={[
            "M-16 5Q-24-17-3-21Q22-24 18 5Q16 17 22 22Q12 25 8 17Q-5 11-22 22Q-14 14-16 5Z",
            "M-17 6Q-24-21-4-22Q18-26 19 0L14 16-15 15Z",
            "M-16 6Q-21-12-12-15L-14-21Q18-25 18-6L14 8Z",
            "M-18 18Q-27 15-21 7Q-29 0-21-7Q-23-20-11-19Q-1-27 8-20Q21-22 21-9Q29-3 22 5Q27 17 16 18Z",
          ][hair]} />
          {ears && <path fill={ink.S} d="M-12 4-24-2Q-20 11-12 10M12 4 24-2Q20 11 12 10" />}
          <path fill={pigment("skin")} d="M-15-4Q-9-20 9-14Q19-9 15 6Q13 14 1 17Q-12 15-15 7Z" />
          <path fill={ink["+"]} opacity=".36" stroke="none" d="M-9-7Q-4-13 10-10L13-3V6Q11 13 1 15Q-10 12-10 4Z" />
          <path fill={pigment("hair")} d="M-17 6Q-23-15-6-20Q14-25 18-9L16 2Q9-2 7-10Q-1-3-12-4L-14 8Z" />
          <path fill="none" stroke={ink["^"]} strokeWidth="2.2" d={hair === 1 ? "M-15-10Q-3-21 13-13" : "M-13-10Q-7-16 1-16"} strokeDasharray={hair === 1 ? "3 3" : undefined} />
          {horns && <path fill="#ccb28d" d="M-17-10Q-24-17-19-26Q-16-18-9-16ZM17-10Q24-17 19-26Q16-18 9-16Z" />}
          {[-1, 1].map(side => (
            <g key={side} transform={`translate(${side * 7} 3) scale(${side} 1)`}>
              <path stroke={ink.h} fill="none" d={["M-3-5h6","M-3-5q4-3 6 0","M-3-4l6-2","M-3-6l6 2"][brow]} />
              <ellipse rx="2.5" ry={eyes === 1 ? 2.8 : 2.1} fill={eyes === 3 ? ink.e : "#20172b"} />
              <path stroke={ink.e} d="M-1 1.7h2" /><circle cx="-.8" cy="-.65" r=".65" fill="#fff2db" stroke="none" />
              {eyes === 2 && <path d="M1-2l3-2" />}
              {mark === 1 && <path d="M-2 5h.2M1 4h.2M3 5h.2" stroke={ink.s} />}
              {ornament === 1 && <ellipse cx="9" cy="8" rx="2" ry="3" fill="none" stroke={gold} />}
              {ornament === 3 && <circle r="5.3" fill="none" stroke="#824321" />}
            </g>
          ))}
          <path d={["M0 5v2h1","M-1 7q1 2 2 0","M0 3l-1 4h2","M-1 7l2-1"][nose]} stroke={ink.s} fill="none" />
          <path d={d[10] === 2 ? "M-3 10q3 4 6 0" : "M-2 11q2 1 4 0"} stroke={ink.l} strokeWidth={d[10] === 1 ? 2.4 : 1.5} fill="none" />
          {mark === 2 && <path d="M9 5l-3 5" stroke={ink.s} />}
          {mark === 3 && <path d="M-11 6l2 3 2-3" stroke="#f2efff" fill="none" />}
          {ornament === 2 && <path d="M-15-10L0-4 15-10M0-8v6" stroke={gold} fill="none" />}
          {first === "orren" && <path fill="none" stroke={gold} d="M-11 3q4-6 8 0q-4 6-8 0m14 0q4-6 8 0q-4 6-8 0m-6 0h6" />}
          {first === "ysra" && <path fill="#233856" stroke={gold} d="M-18-9-20-21-10-18Q0-32 10-18L20-21 18-9Q0-16-18-9Z" />}
        </g>
      </g>
    </g>
  )
}
