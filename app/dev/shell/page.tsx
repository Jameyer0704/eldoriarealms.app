import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { GameShellPreview } from "@/components/shell/game-shell-preview"

export const metadata: Metadata = {
  title: "Game shell preview",
  robots: { index: false, follow: false },
}

/** Local layout preview for the responsive game shell. Production builds 404. */
export default async function DevShellPage({
  searchParams,
}: {
  searchParams: Promise<{ dialogue?: string }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const { dialogue } = await searchParams
  return <GameShellPreview initialDialogueOpen={dialogue === "1"} />
}
