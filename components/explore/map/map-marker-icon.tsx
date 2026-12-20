import type { MapMarkerKind } from "@/components/explore/map/place-marker-kind"

const stroke = 1.5

export function MapMarkerIcon({
  kind,
  className,
}: {
  kind: MapMarkerKind
  className?: string
}) {
  const common = {
    className,
    width: 16,
    height: 16,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: stroke,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
  }
  switch (kind) {
    case "docks":
      return (
        <svg {...common}>
          <path d="M4 18h16" />
          <path d="M7 14l5-6 5 6" />
          <circle cx="12" cy="8" r="1.2" fill="currentColor" stroke="none" />
        </svg>
      )
    case "tavern":
      return (
        <svg {...common}>
          <path d="M6 8h12v10H6z" />
          <path d="M9 8V5h6v3" />
          <path d="M9 13h6" />
        </svg>
      )
    case "garden":
      return (
        <svg {...common}>
          <path d="M12 20c-3-4-5-7-5-10a5 5 0 0 1 10 0c0 3-2 6-5 10Z" />
          <path d="M12 10v10" />
        </svg>
      )
    case "tower":
      return (
        <svg {...common}>
          <path d="M10 4h4v3h-4z" />
          <path d="M8 7h8v13H8z" />
          <path d="M12 11v4" />
        </svg>
      )
    case "market":
      return (
        <svg {...common}>
          <path d="M5 10h14v8H5z" />
          <path d="M8 10l2-4h4l2 4" />
        </svg>
      )
    case "manor":
      return (
        <svg {...common}>
          <path d="M5 18V9l7-5 7 5v9" />
          <path d="M9 18v-5h6v5" />
        </svg>
      )
    case "grove":
      return (
        <svg {...common}>
          <path d="M6 18c2-5 4-7 6-7s4 2 6 7" />
          <path d="M12 11a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z" />
        </svg>
      )
    case "archive":
      return (
        <svg {...common}>
          <path d="M6 5h12v14H6z" />
          <path d="M9 9h6M9 13h6" />
        </svg>
      )
    default:
      return (
        <svg {...common}>
          <circle cx="12" cy="12" r="6" />
          <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
        </svg>
      )
  }
}