import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { MapDrawerDemo } from "@/components/explore/map/map-drawer-demo"

export const metadata: Metadata = {
  title: "Map drawer demo",
  robots: { index: false, follow: false },
}

/** Local map drawer gallery. Production builds 404. */
export default function DevMapPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <MapDrawerDemo />
}
