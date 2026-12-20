import { notFound } from "next/navigation"
import { ExplorePreview } from "@/components/explore/explore-preview"

export default function DevExplorePage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <ExplorePreview />
}