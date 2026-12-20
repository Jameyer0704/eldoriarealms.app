import type { SVGProps } from "react"

const stroke = 1.5

export function TimeOfDayIcon({
  bucket,
  ...props
}: { bucket: "dawn" | "morning" | "afternoon" | "dusk" | "night" } & SVGProps<SVGSVGElement>) {
  const common = {
    width: 20,
    height: 20,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: stroke,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    ...props,
  }
  switch (bucket) {
    case "dawn":
      return (
        <svg {...common}>
          <path d="M4 16h16" />
          <path d="M12 8V4" />
          <path d="m7.5 10.5 2.5-2.5M16.5 10.5 14 8" />
          <path d="M6 16c2-3 10-3 12 0" opacity={0.7} />
        </svg>
      )
    case "morning":
      return (
        <svg {...common}>
          <circle cx="12" cy="11" r="4" />
          <path d="M12 3v2M12 19v2M4.22 6.22l1.42 1.42M18.36 16.36l1.42 1.42M3 11h2M19 11h2" />
        </svg>
      )
    case "afternoon":
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="5" />
          <path d="M12 2v2M12 20v2M4 12H2M22 12h-2" />
        </svg>
      )
    case "dusk":
      return (
        <svg {...common} style={{ color: "var(--el-gold, #f2be72)", ...props.style }}>
          <path d="M4 17h16" />
          <path d="M8 14a4 4 0 0 1 8 0" />
          <path d="M12 7V4" />
        </svg>
      )
    default:
      return (
        <svg {...common} style={{ color: "var(--el-moon, #a9bdf2)", ...props.style }}>
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 6.5 6.5 0 1 0 20 14.5Z" />
          <path d="M18 5l1 1" opacity={0.6} />
        </svg>
      )
  }
}