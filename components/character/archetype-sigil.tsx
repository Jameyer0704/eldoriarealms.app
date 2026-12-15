import { cn } from "@/lib/utils"

const SIGIL_LETTER: Record<string, string> = {
  enchantress: "E",
  scholar: "S",
  shadow: "Sh",
  knight: "K",
  wanderer: "W",
  devoted: "D",
}

/** Gilt monogram on ink when generated art is unavailable. */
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
  const fontSize = letter.length > 1 ? 14 : compact ? 17 : 20
  return (
    <div
      className={cn("flex h-full w-full items-center justify-center bg-background", className)}
      aria-hidden
    >
      <svg viewBox="0 0 48 48" className="h-[60%] w-[60%]" role="presentation">
        <circle cx="24" cy="24" r="22" fill="#153044" stroke="#f4bd6e" strokeWidth="1.15" />
        <text
          x="24"
          y={compact ? 29 : 30}
          textAnchor="middle"
          fill="#f4bd6e"
          fontSize={fontSize}
          fontFamily="ui-serif, Georgia, serif"
          fontWeight="600"
        >
          {letter}
        </text>
      </svg>
    </div>
  )
}