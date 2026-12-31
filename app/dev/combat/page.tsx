import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { CombatDemo } from "@/components/combat/combat-demo"
import { eldoriaFontVariables } from "@/components/story/story-fonts"
import "@/styles/eldoria-theme.css"

export const metadata: Metadata = {
  title: "Combat demo",
  robots: { index: false, follow: false },
}

/** Local combat strip gallery. Production builds 404. */
export default function DevCombatPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <div className={eldoriaFontVariables}>
      <CombatDemo />
    </div>
  )
}
