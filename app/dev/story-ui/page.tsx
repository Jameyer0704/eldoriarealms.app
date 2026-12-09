import { notFound } from "next/navigation"
import { StoryUiPreview } from "@/components/story/story-ui-preview"

export default function DevStoryUiPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <StoryUiPreview />
}