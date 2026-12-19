import { notFound } from "next/navigation"
import { TextAreaPreview } from "@/components/story-text/text-area-preview"

export default function DevTextAreaPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <TextAreaPreview />
}