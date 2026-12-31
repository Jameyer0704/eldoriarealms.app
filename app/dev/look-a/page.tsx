import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { eldoriaFontVariables } from "@/components/story/story-fonts"
import { LookADemo } from "./look-a-demo"
import "@/styles/eldoria-theme.css"

export const metadata: Metadata = {
  title: "Look A cinematic HUD",
  robots: { index: false, follow: false },
}

/** Local look A gallery. Production builds 404. */
export default async function DevLookAPage({
  searchParams,
}: {
  searchParams: Promise<{ mode?: string; instant?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const params = await searchParams
  return (
    <div className={eldoriaFontVariables}>
      <LookADemo combat={params.mode === "combat"} instant={params.instant === "1"} />
    </div>
  )
}
