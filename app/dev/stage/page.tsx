import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { StageDemo } from "@/components/stage/stage-demo"

export const metadata: Metadata = {
  title: "Scene Stage demo",
  robots: { index: false, follow: false },
}

/** Local Scene Stage gallery. Production builds 404. */
export default function DevStagePage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <StageDemo />
}
