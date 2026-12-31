import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Combat3dDemoLoader } from "./combat3d-demo-loader"

export const metadata: Metadata = {
  title: "3D combat demo",
  robots: { index: false, follow: false },
}

/** Local in-world combat gallery. Production builds 404. */
export default function DevCombat3dPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <Combat3dDemoLoader />
}
