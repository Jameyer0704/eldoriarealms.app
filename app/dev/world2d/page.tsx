import { notFound } from "next/navigation"
import { serializeExploreScenesPack } from "@/lib/game/explore/explore-scenes-pack"
import { isWorld2dDevSandboxEnabled } from "@/lib/world2d/dev-sandbox"
import { sliceRegionIdForExploreLocation } from "@/lib/world2d/location-id"
import { World2dDevSandbox } from "@/components/world2d/world2d-dev-sandbox"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

export const dynamic = "force-dynamic"

type SandboxQuery = {
  location?: string | string[]
  seed?: string | string[]
}

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

function regionFromLocation(raw: string | undefined): World2dSliceRegionId {
  const value = (raw ?? "rivervale").trim().toLowerCase()
  if (value === "harbor" || value === "harbor_estuary" || value === "harbor-estuary") {
    return "harbor_estuary"
  }
  if (value === "rivervale") return "rivervale"
  return sliceRegionIdForExploreLocation(value) ?? "rivervale"
}

function seedFromQuery(raw: string | undefined): number {
  const parsed = Number(raw)
  if (Number.isFinite(parsed)) return parsed >>> 0
  return 1
}

/** Local Phaser world sandbox. 404 unless development and ELDORIA_DEV_SANDBOX=1. */
export default async function DevWorld2dPage({
  searchParams,
}: {
  searchParams: Promise<SandboxQuery>
}) {
  if (!isWorld2dDevSandboxEnabled()) notFound()
  const query = await searchParams
  const regionId = regionFromLocation(first(query.location))
  const seed = seedFromQuery(first(query.seed))
  const scenes = serializeExploreScenesPack()
  return <World2dDevSandbox regionId={regionId} seed={seed} scenes={scenes} />
}
