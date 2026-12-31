import { notFound } from "next/navigation"

export const dynamic = "force-dynamic"

/** Phaser world sandbox retired with the Scene Stage cutover. */
export default function DevWorld2dPage(_props?: {
  searchParams?: Promise<Record<string, string | string[] | undefined>>
}) {
  notFound()
}
