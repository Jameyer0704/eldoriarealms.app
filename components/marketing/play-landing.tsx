import { PublicShell } from "@/components/marketing/public-shell"

export function PlayLanding({
  heading,
  lede,
  points,
  jsonLd,
}: {
  heading: string
  lede: string
  points: string[]
  jsonLd: Record<string, unknown>
}) {
  return (
    <PublicShell title={heading} kicker="Play free in the browser">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-base text-foreground/90 leading-relaxed">{lede}</p>
      <ul className="list-disc pl-5 space-y-2 text-sm text-muted-foreground">
        {points.map((point) => (
          <li key={point}>{point}</li>
        ))}
      </ul>
    </PublicShell>
  )
}