import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { eldoriaFontVariables } from "@/components/story/story-fonts"
import { StoryDemo } from "./story-demo"
import "@/styles/eldoria-theme.css"

export const metadata: Metadata = {
  title: "Story UI preview",
  robots: { index: false, follow: false },
}

export default function DevStoryPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return (
    <div className={eldoriaFontVariables}>
      <StoryDemo />
    </div>
  )
}
