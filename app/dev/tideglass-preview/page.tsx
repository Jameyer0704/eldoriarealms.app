import { notFound } from "next/navigation"
import { TidePreview } from "./preview"

export default function TidePreviewPage() {
  if (process.env.NODE_ENV === "production" || process.env.SKIP_DATABASE !== "1") notFound()
  return <TidePreview />
}
