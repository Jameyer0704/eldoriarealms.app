import { notFound } from "next/navigation"
import { ExplorePreview } from "@/components/explore/explore-preview"
import { buildPlayerAction, validateExplorePlayerAction } from "@/lib/game/explore/action-validate"
import { sceneForRenderer } from "@/lib/game/explore/hotspot-overlays"
import { getExploreSceneByLocationId } from "@/lib/game/explore/load-scenes"

type PreviewQuery = { from?: string | string[]; via?: string | string[] }

export default async function DevExplorePage({
  searchParams,
}: {
  searchParams: Promise<PreviewQuery>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const { from, via } = await searchParams
  const start = "loc-harbor-docks"
  if (from === undefined && via === undefined) {
    const docks = getExploreSceneByLocationId(start)
    if (!docks) notFound()
    return <ExplorePreview scene={sceneForRenderer(docks)} />
  }
  // A URL names an exit, never an arbitrary destination. Validate it again on reload.
  if (typeof from !== "string" || typeof via !== "string") notFound()
  const source = getExploreSceneByLocationId(from)
  if (!source) notFound()
  const scene = sceneForRenderer(source)
  const exit = scene.exits.find((e) => e.hotspotId === via)
  const hotspot = scene.hotspots.find((h) => h.id === via && h.type === "door")
  if (!exit || !hotspot || exit.lockedUntil) notFound()
  const action = buildPlayerAction({
    sessionId: "explore-dev-preview",
    source: "radial",
    verb: "go_through",
    hotspot,
    clientTurn: 0,
  })
  const checked = validateExplorePlayerAction(
    {
      locationId: scene.locationId,
      action,
      conditionContext: { time: "dusk" },
    },
    scene,
  )
  if (!checked.ok) notFound()

  const next = getExploreSceneByLocationId(exit.to)
  if (!next) notFound()
  return <ExplorePreview scene={sceneForRenderer(next)} from={scene.locationId} />
}
