import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { storyDisplay } from "@/components/story/story-fonts"
import { StoryDemo } from "./story-demo"

export const metadata: Metadata = {
  title: "Story UI preview",
  robots: { index: false, follow: false },
}

export default function DevStoryPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <div className={storyDisplay.variable}>
      <StoryDemo />
    </div>
  )
}
