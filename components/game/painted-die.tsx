"use client"

import { useId } from "react"

const cut = {
  4: { edge: "32,7 57,51 7,51", faces: ["32,7 35,36 7,51", "32,7 57,51 35,36", "7,51 35,36 57,51"] },
  6: { edge: "32,7 55,19 55,46 32,58 9,46 9,19", faces: ["32,7 55,19 32,31 9,19", "9,19 32,31 32,58 9,46", "32,31 55,19 55,46 32,58"] },
  8: { edge: "32,4 56,31 32,60 8,31", faces: ["32,4 34,32 8,31", "32,4 56,31 34,32", "8,31 34,32 32,60", "34,32 56,31 32,60"] },
  10: { edge: "32,5 52,16 58,33 32,59 6,33 12,16", faces: ["32,5 12,16 6,33 23,43", "32,5 23,43 32,59 43,40", "32,5 52,16 58,33 43,40", "6,33 23,43 32,59", "43,40 58,33 32,59"] },
  12: { edge: "32,5 55,17 59,39 43,56 21,56 5,39 9,17", faces: ["32,5 9,17 18,30 32,18 46,28 55,17", "18,30 32,18 46,28 40,44 24,44", "9,17 18,30 24,44 21,56 5,39", "46,28 55,17 59,39 43,56 40,44", "24,44 40,44 43,56 21,56"] },
  20: { edge: "32,4 56,18 58,43 32,59 7,44 8,18", faces: ["32,4 8,18 18,37", "32,4 18,37 46,37", "32,4 56,18 46,37", "8,18 7,44 18,37", "56,18 58,43 46,37", "18,37 7,44 32,59", "18,37 32,59 46,37", "46,37 32,59 58,43"] },
} as const

export function PaintedDie({ sides = 20, size = 28 }: { sides?: number; size?: number }) {
  const id = useId()
  const die = cut[sides as keyof typeof cut] ?? cut[20]
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" focusable="false" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-stone`} x2="80%" y2="100%">
          <stop stopColor="#9db6aa" /><stop offset=".37" stopColor="#416466" />
          <stop offset=".78" stopColor="#29293b" /><stop offset="1" stopColor="#1e202b" />
        </linearGradient>
        <linearGradient id={`${id}-foil`} x2="100%" y2="88%">
          <stop stopColor="#f3dfb1" /><stop offset=".53" stopColor="#b28a58" /><stop offset="1" stopColor="#62472e" />
        </linearGradient>
      </defs>
      <ellipse cx="32" cy="58" rx="23" ry="3.8" fill="#130f19" opacity=".47" />
      {die.faces.map((points, i) => (
        <polygon key={points} points={points} fill={`url(#${id}-stone)`}
          fillOpacity={[.78, 1, .87, .62][i % 4]} stroke={`url(#${id}-foil)`} strokeWidth=".75" />
      ))}
      <polygon points={die.edge} fill="none" stroke={`url(#${id}-foil)`} strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  )
}
