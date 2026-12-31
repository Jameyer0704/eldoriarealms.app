import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { AudioBoard } from "./audio-board"

export const metadata: Metadata = {
  title: "Game audio board",
  robots: { index: false, follow: false },
}

/** Local audio gallery. Production builds 404. */
export default function DevAudioPage() {
  if (process.env.NODE_ENV === "production") notFound()
  return <AudioBoard />
}
