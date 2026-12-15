import { useId } from "react"
import styles from "./tideglass.module.css"

export function WitnessWindow({ captain }: { captain: boolean }) {
  const id = useId()
  const arch = "M60 239V132Q60 48 214 9Q368 48 368 132V239Z"
  return (
    <figure className={styles.map} style={{ margin: 0 }}>
      <svg viewBox="0 0 428 248" className="w-full" aria-hidden="true">
        <defs>
          <linearGradient id={id + "night"} x2="0" y2="1">
            <stop stopColor="#171e4d" />
            <stop offset=".65" stopColor="#926084" />
            <stop offset="1" stopColor="#ffc48b" />
          </linearGradient>
          <radialGradient id={id + "light"}>
            <stop stopColor="#ffeb9b" stopOpacity=".95" />
            <stop offset="1" stopColor="#ffae59" stopOpacity="0" />
          </radialGradient>
          <clipPath id={id + "frame"}>
            <path d={arch} />
          </clipPath>
        </defs>
        <path d={arch} fill="none" stroke="#574457" strokeWidth="18" />
        <path d={arch} fill="none" stroke="#c1926a" strokeWidth="3" />
        <g clipPath={`url(#${id}frame)`}>
          <path fill={`url(#${id}night)`} d="M0 0H428V165H0Z" />
          <path fill="#ffdfac" d="M169 48a28 28 0 1 0 24 39a25 25 0 0 1-24-39" />
          <g fill="#ffe2b7" className={styles.glow}>
            {Array.from({ length: 33 }, (_, i) => (
              <circle
                key={i}
                cx={75 + ((i * 73) % 280)}
                cy={20 + ((i * 29) % 102)}
                r={i % 4 === 0 ? 1.4 : 0.7}
              />
            ))}
            {!captain && <path d="M267 49l2 11 10 2-10 2-2 11-2-11-10-2 10-2Z" />}
          </g>
          <path fill="#453656" d="M49 116l53-31 37 34 55-12 47 17 69-41 62 20v66H48Z" />
          <path
            fill="#1c233f"
            d="M49 140h32v-25l17-19 17 19v23h12v-10h27v13h62v-16h30v14h18v-30l28-27 28 27v22l28-21 34 21v38H49Z"
          />
          <path
            stroke="#ffcf8d"
            strokeWidth="4"
            strokeDasharray="4 9"
            d="M90 120h18m27 14h15m70-3h23m31-14h39m-39 12h39m15 7h35"
          />
          <path fill="#234156" d="M50 153H380V244H50Z" />
          <g strokeLinecap="round" className={styles.water}>
            <path
              stroke="#a38397"
              strokeWidth="2"
              d="M92 165h33m36 27h23m120-18h31m-208 1h18m112 25h58m-130 12h13m-36-55h51m14 21h13"
            />
            <path stroke="#f0bf8c" d="M275 158h32m-29 6h18m-9 6h16m-25 9h12m-142-13h42m-24 10h7" />
            <path fill="#101b29" d="M202 184h65l-15 9h-39Z" />
            <path fill="#e8bc94" d="M231 182v-39l-22 39Zm3 0v-28l20 28Z" />
          </g>
        </g>
        <path d="M0 233h428v15H0Z" fill="#543344" />
        <path d="M0 234h428" stroke="#ce9164" strokeWidth="2" />
        <path
          d="M71 233l18-29q78-9 123 10 46-19 124-10l18 29Z"
          fill="#6f3d3a"
          stroke="#d59c67"
          strokeWidth="2"
        />
        <path
          d="M81 229l13-32q70-9 118 13 44-22 119-13l13 32q-83-11-132 6-46-17-131-6"
          fill="#e4bb83"
        />
        <path
          d="M212 210v24m-94-31q47-3 80 10m-90-4q48-3 81 8m-72-1q40-3 78 7m31-8q31-13 75-11m-67 15q33-11 61-8"
          fill="none"
          stroke="#94594c"
          strokeWidth="2"
        />
        <path d="M67 230l-6-54 24-21 23 21-6 54Z" fill="#382535" stroke="#c48b50" strokeWidth="3" />
        <path d="M71 184h27l-3 37H74Z" fill="#ffbc66" />
        <circle cx="84" cy="201" r="61" className={styles.glow} fill={`url(#${id}light)`} />
        {captain ? (
          <g fill="#23506d" stroke="#73a7af" strokeWidth="2">
            <path d="M364 203q27-9 17 13l-19 4" />
            <path d="M331 198q22 4 40 0l-4 25q-16 7-32 0Z" />
          </g>
        ) : (
          <path fill="#8be0da" d="M291 207l2 6 6 2-6 2-2 6-2-6-6-2 6-2Z" />
        )}
      </svg>
      <figcaption className={styles.caption} style={{ paddingInline: "0.8rem" }}>
        {captain
          ? "Ysra’s window overlooks the first ferry."
          : "Orren’s star marks a clause in the oath."}
      </figcaption>
    </figure>
  )
}
