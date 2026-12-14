import { cn } from "@/lib/utils"

const SIGIL_LETTER: Record<string, string> = {
  enchantress: "E",
  scholar: "S",
  shadow: "Sh",
  knight: "K",
  wanderer: "W",
  devoted: "D",
}

/** Rose monogram on plum when generated art is unavailable. */
export function ArchetypeSigil({
  archetypeId,
  className,
  compact,
}: {
  archetypeId: string
  className?: string
  compact?: boolean
}) {
  const letter = SIGIL_LETTER[archetypeId] ?? archetypeId.slice(0, 1).toUpperCase()
  return (
    <div
      className={cn(
        "flex h-full w-full items-center justify-center bg-[oklch(0.22_0.04_345)]",
        className,
      )}
      aria-hidden
    >
      <svg viewBox="0 0 48 48" className="h-[70%] w-[70%]" role="presentation">
        <circle
          cx="24"
          cy="24"
          r="20"
          fill="none"
          stroke="oklch(0.72 0.08 15)"
          strokeWidth="1.25"
          opacity="0.85"
        />
        <text
          x="24"
          y={compact ? 28 : 30}
          textAnchor="middle"
          fill="oklch(0.78 0.1 15)"
          fontSize={compact || letter.length > 1 ? 14 : 18}
          fontFamily="ui-serif, Georgia, serif"
          fontWeight="600"
        >
          {letter}
        </text>
      </svg>
    </div>
  )
}