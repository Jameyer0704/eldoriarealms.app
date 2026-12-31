import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { LevelsDevClient } from "./levels-dev-client"

export const metadata: Metadata = {
  title: "World3D levels",
  robots: { index: false, follow: false },
}

/** Local LevelDef gallery. Production builds 404. */
export default function DevLevelsPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <LevelsDevClient />
}
