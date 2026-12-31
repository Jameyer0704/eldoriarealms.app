import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { ActorsDemo } from "./actors-demo"

export const metadata: Metadata = {
  title: "Actors demo",
  robots: { index: false, follow: false },
}

/** Local 3D actor gallery. Production builds 404. */
export default function DevActorsPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <ActorsDemo />
}
