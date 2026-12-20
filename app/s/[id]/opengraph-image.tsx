import {
  SHARE_OG_ALT,
  SHARE_OG_CONTENT_TYPE,
  SHARE_OG_SIZE,
  renderShareOgImage,
} from "@/components/share/share-og-card"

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
  return renderShareOgImage(id)
}
