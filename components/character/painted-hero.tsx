import { useId } from "react"
import { harborPalette } from "@/lib/game/harbor-palette"

// Adult figure drawn around a fixed ground anchor. Keep scale and foot position
// stable across custom builds so existing maps and movement paths still fit.
const hairstyles = [
  "M-4-79Q-7-80-7-73C-6-68-10-64-7-60Q-5-63-3-63C-3-66-1-70 2-71Q5-72 5-65L9-66Q7-70 7-76Q7-85-1-85Z",
  "M-6-77Q-8-83-3-85Q4-87 6-81Q8-76 4-71L5-65Q2-65 2-70L3-75L-4-73Z",
  "M-6-77Q-8-83-3-85Q3-87 6-82L6-78L4-76L-2-82L-5-78Z",
  "M-6-74Q-9-76-7-79Q-9-83-5-84Q-3-88 0-85Q4-88 6-83Q9-82 7-79Q10-77 7-73Q9-70 5-69L3-73L-3-74L-5-70Q-8-71-6-74Z",
]

export function PaintedHero({ look, ancestry }: { look?: string; ancestry?: string }) {
  const id = useId()
  const { ink, details } = harborPalette(look)
  const [,,,build,hair,eyes,,nose,mark,brow,mouth,jewel] = details
  const shoulders = [1.06,.88,1.14,1.01][build]
  const stature = [1,.99,.97,.93][build]
  const paint = (name: string) => `url(#${id}-${name})`
  const affinity = ancestry === "high-elf" || ancestry === "fae" || ancestry === "half-vampire"
  const brass = "#cead77"
  const position = `scale(${shoulders} ${stature})`
  return (
    <g data-hero-figure="adult" transform={position} strokeLinejoin="round" strokeLinecap="round">
      <defs>
        <linearGradient id={`${id}-velvet`} x2="85%" y2="95%">
          <stop stopColor={ink["*"]} stopOpacity=".93" /><stop offset=".28" stopColor={ink.C} />
          <stop offset=".64" stopColor={ink.c} /><stop offset="1" stopColor="#252633" />
        </linearGradient>
        <linearGradient id={`${id}-lining`} x1="1%" y1="0" x2="78%" y2="100%">
          <stop stopColor="#744657" /><stop offset=".38" stopColor="#432a3d" /><stop offset="1" stopColor={ink.c} />
        </linearGradient>
        <linearGradient id={`${id}-leather`} x2="100%" y2="82%">
          <stop stopColor="#5a4641" /><stop offset=".4" stopColor="#33303b" /><stop offset="1" stopColor="#171f2f" />
        </linearGradient>
        <radialGradient id={`${id}-skin`} cx="32%" cy="26%" r="75%">
          <stop stopColor={ink["+"]} /><stop offset=".57" stopColor={ink.S} /><stop offset="1" stopColor={ink.s} />
        </radialGradient>
        <linearGradient id={`${id}-hair`} x2="75%" y2="88%">
          <stop stopColor={ink["^"]} /><stop offset=".32" stopColor={ink.H} /><stop offset="1" stopColor={ink.h} />
        </linearGradient>
      </defs>

      <ellipse cy="0" rx="14" ry="2.4" fill="#151f2c" opacity=".46" />
      <path fill={paint("lining")} d="M-7-65Q-14-58-15-45Q-16-27-22-11Q-13-8-5-15L1-21Q9-13 16-14Q11-27 10-48L7-63Z" />
      <path d="M-13-54Q-16-29-20-13M8-58Q7-37 14-16" fill="none" stroke={brass} strokeOpacity=".66" strokeWidth=".62" />
      <g data-anatomy="legs" fill={paint("leather")} stroke="#201f2c" strokeWidth=".6">
        <path d="M-9-42Q-10-34-7-23L-7-6L-9-4L-14-2L-13 0H-5L-3-3L-2-21L0-36L2-22L5-4L4-1L5 0H14L15-2L10-5L8-23L9-41Z" />
        <path d="M-7-18L-2-20L-3-4L-5-1H-13M4-20L9-18L10-5L14-2" fill="none" stroke="#95715a" strokeWidth=".66" />
        <path d="M-7-17l5-1M-6-14l4-1M5-17l4 1M6-14l4 1" fill="none" stroke={brass} strokeWidth=".42" />
      </g>
      <path fill={paint("velvet")} stroke="#40323b" strokeWidth=".48" d="M-4-68Q-9-68-12-62Q-14-55-15-48L-17-39L-13-37L-9-49L-8-53L-7-47L-10-30L-3-30L0-39L4-31L10-32L7-47L8-54L10-50L14-38L18-39L15-50L12-61Q11-65 4-68Z" />
      <path fill={paint("skin")} d="M-17-40l-2 3 1.5 3L-15-35l2-3Zm31 1 1 4 2 1 2-3-1-3Z" />
      <path fill="#362a3b" stroke={brass} strokeWidth=".58" d="M-4-68L1-62L5-68L8-63L5-51L0-46L-6-58L-7-63Z" />
      <path fill={paint("skin")} d="M-2.5-72L2.8-72L3.2-67L.6-64.9L-3.1-67Z" />
      <path d="M-10-59Q-13-54-13-49m23-10q2 5 3.3 10M-6-46Q-6-38-8-34m13-12q0 7 3 12" fill="none" stroke={ink["*"]} opacity=".56" strokeWidth=".58" />
      <path fill="#392836" stroke={brass} strokeWidth=".58" d="M-7-45Q0-44 8-45L9-42Q0-41-8-42Z" />
      <path fill={brass} d="m.7-46 2.4 2-2 2.5-2.3-1.8Z" />
      <path fill="#efd6a3" d="M-8-63l1.2 1.6 2-.4-.9 1.7.5 1.9-1.6-1.2-1.7.8.8-1.9Z" />

      <g data-anatomy="head">
        <path fill={paint("hair")} d={hairstyles[hair]} />
        {affinity && <path fill={ink.S} d="M-3.8-77-9-79l4.8 5.7 1.4.25m7-3.95L9-79l-4.3 5.6-1.2.4" />}
        <path data-anatomy="face" fill={paint("skin")} stroke={ink.s} strokeWidth=".19" d="M-.5-83.6Q4.9-83.4 5.1-78.7L4.4-75.3Q3.5-72.3.45-71.1Q-2.4-71.5-4-74.6L-5.1-78.7Q-4.8-83.3-.5-83.6Z" />
        <path fill={paint("hair")} d={hair===2?"M-5.1-77Q-8-83-3.5-84.8Q3-87 6-81.2L5-77.8 3.2-81.8Q-.4-79.8-4-80.1Z":"M-5.2-76.3Q-8-82.3-3-84.7Q2-87 5.5-82.6L5-78.3Q3.1-79.7 2.7-82Q.2-78.8-4-78.9Z"} />
        <path d={hair===1?"M-5.6-81.9Q.9-88 4.6-82.3":"M-5-81.3Q-2.1-85 .8-84.3"} fill="none" stroke={ink["^"]} strokeWidth=".51" strokeOpacity=".76" strokeDasharray={hair===1?".7 .6":undefined} />
        {ancestry === "tiefling" && <path fill="#d7b592" stroke="#734b4c" strokeWidth=".24" d="M-5-81Q-8-84-7-89Q-5.6-85-3.4-84Zm10 0Q8-84 7-89Q5.6-85 3.4-84Z" />}
        {[-1,1].map(side=>(
          <g key={side} transform={`translate(${side*2.25} -77.15) scale(${side} 1)`}>
            <path d={["M-.97-.87l1.93-.1","M-.97-.77q.9-.66 1.93-.1","M-.97-.95l1.93-.26","M-.97-1.07l1.93.26"][brow]} fill="none" stroke={ink.h} strokeWidth={brow===2?".45":".28"} />
            <path d={["M-.97 0q.99-.66 1.96 0q-.88.39-1.96 0Z","M-.97 0q.99-1 1.96 0q-.88.69-1.96 0Z","M-.97 0q.99-.66 2.04-.28q-.8.69-2.04.28Z","M-.97 0q.99-.66 1.96 0q-.88.39-1.96 0Z"][eyes]} fill={eyes===3?ink.e:"#fbedd6"} stroke={ink.h} strokeWidth=".2" />
            <circle r=".29" cy="-.09" fill={ink.e} />
            {mark===1 && <path d="M-.55 1.37h.12m.72.14h.12m.51-.34h.12" stroke={ink.s} strokeWidth=".25" />}
            {jewel===1 && <path d="M2.9 1.2q1.3.5.3 1.55" fill="none" stroke={brass} strokeWidth=".52" />}
            {jewel===3 && <ellipse rx="1.38" ry=".87" fill="none" stroke="#876442" strokeWidth=".32" />}
          </g>
        ))}
        <path d={["M0-77l-.45 2h.62","M-.61-75.26q.46.48 1.13.19","M.05-77.68l-.65 2.53h1.14","M-.55-75.1l1.1-.41"][nose]} fill="none" stroke={ink.s} strokeWidth=".28" />
        <path d={mouth===2?"M-.96-73.55q1.14.79 2.17-.12":"M-1.07-73.65Q0-73.44 1.15-73.7"} fill="none" stroke={ink.l} strokeWidth={mouth===1?".54":".34"} />
        {mark===2 && <path d="M3.6-76l-1.02 1.89" stroke={ink.s} strokeWidth=".36" />}
        {mark===3 && <path d="m-3.5-75.5.65.95.55-1.1" fill="none" stroke="#f7e7c8" strokeWidth=".32" />}
        {jewel===2 && <path d="M-4.7-80.6 0-79.2l4.6-1.45M0-79.2v.95" fill="none" stroke={brass} strokeWidth=".45" />}
        {jewel===3 && <path d="M-.86-77.15H.86" stroke="#876442" strokeWidth=".25" />}
      </g>
    </g>
  )
}
