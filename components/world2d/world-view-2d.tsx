"use client"

import dynamic from "next/dynamic"
import type { ReactNode } from "react"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

export type WorldView2DProps = {
  sessionId: string
  regionId: World2dSliceRegionId
  scene: ExploreScene
  exploreScenesByLocationId: Record<string, ExploreScene>
  storyMemory: Record<string, unknown> | null | undefined
  harborLook?: string
  ancestry?: string
  allowMature: boolean
  disabled?: boolean
  persistProgress?: boolean
  spawnSeed?: number
  className?: string
  onSubmitExploreTurn: (payload: ExploreActionRequest, hint: string) => Promise<void>
  fallback?: ReactNode
}

const WorldView2DInner = dynamic(() => import("./world-view-2d-inner"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full min-h-[38dvh] w-full items-center justify-center bg-muted/30 text-sm text-muted-foreground">
      Loading world…
    </div>
  ),
})

export function WorldView2D(props: WorldView2DProps) {
  return <WorldView2DInner {...props} />
}