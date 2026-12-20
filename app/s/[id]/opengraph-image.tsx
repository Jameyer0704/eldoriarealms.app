import { notFound } from "next/navigation"
import {
  SHARE_OG_ALT,
  SHARE_OG_CONTENT_TYPE,
  SHARE_OG_SIZE,
  renderShareOgImage,
} from "@/components/share/share-og-card"
import { inspectPublicShareSnapshot } from "@/components/share/share-store"
import { sessionEverMature } from "@/components/share/session-ever-mature"

export const alt = SHARE_OG_ALT
export const size = SHARE_OG_SIZE
export const contentType = SHARE_OG_CONTENT_TYPE
export const dynamic = "force-dynamic"

export default async function ShareOpenGraphImage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const view = await inspectPublicShareSnapshot(id)
  if (view.kind === "blocked") notFound()
  if (view.kind === "ok" && (await sessionEverMature(view.sessionId))) notFound()
  return renderShareOgImage(id)
}
