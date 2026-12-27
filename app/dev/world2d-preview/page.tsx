import { notFound } from "next/navigation"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"
import { REGION_HUB_EXPLORE_LOCATION } from "@/lib/world2d/region-slice"
import type { World2dSliceRegionId } from "@/lib/world2d/types"
import { World2dPreview } from "./preview"

/** Local Phaser host preview. Production builds 404. */
export default async function DevWorld2dPreviewPage({
  searchParams,
}: {
  searchParams: Promise<{ region?: string | string[]; time?: string | string[] }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const query = await searchParams
  const regionId: World2dSliceRegionId = query.region === "harbor_estuary" ? "harbor_estuary" : "rivervale"
  const time = typeof query.time === "string" ? query.time : "afternoon"
  const hubId = REGION_HUB_EXPLORE_LOCATION[regionId]
  const scene = getExploreSceneByLocationId(hubId)
  if (!scene) notFound()
  return (
    <World2dPreview
      regionId={regionId}
      scene={sceneForRenderer(scene)}
      scenes={serializeExploreScenesPack()}
      time={time}
    />
  )
}
