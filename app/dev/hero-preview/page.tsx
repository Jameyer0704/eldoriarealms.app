import { notFound } from "next/navigation"
import { HeroPreview } from "@/components/character/hero-preview"

/** Local preview of hero creation. Production builds 404. */
export default async function DevHeroPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ step?: string; random?: string; name?: string; mode?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const params = await searchParams
  const step = Math.min(6, Math.max(1, Number(params.step) || 1))
  return (
    <HeroPreview
      initialStep={step}
      initialName={params.name ?? (step > 1 ? "Maris" : "")}
      startRandomized={params.random === "1"}
      initialMode={params.mode === "advanced" ? "advanced" : "guided"}
    />
  )
}
