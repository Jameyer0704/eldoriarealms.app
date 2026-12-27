"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { WorldView2D } from "@/components/world2d/world-view-2d"
import type { ExploreActionRequest } from "@/lib/game/explore/action-types"
import type { ExploreScene } from "@/lib/game/explore/schema"
import {
  encounterAtTile,
  encounterTriggersFromExploreScenes,
  encounterTriggersFromRegionJson,
} from "@/lib/world2d/encounters"
import { lookupExploreScene } from "@/lib/world2d/location-id"
import { getRegionJson } from "@/lib/world2d/region-loader"
import type { World2dSliceRegionId } from "@/lib/world2d/types"

type PlayerProbe = {
  tileX: number
  tileY: number
  regionId: string
}

export function World2dDevSandbox({
  regionId,
  seed,
  scenes,
}: {
  regionId: World2dSliceRegionId
  seed: number
  scenes: Record<string, ExploreScene>
}) {
  const region = getRegionJson(regionId)
  const scene =
    lookupExploreScene(scenes, region.hubLocationId) ?? Object.values(scenes)[0] ?? null
  const [storyMemory, setStoryMemory] = useState<Record<string, unknown>>({
    explore: { pos: {}, shops: {}, takenLoot: [], mode: "explore" },
    scene: { where: region.hubLocationId, present: [], timeOfDay: "dusk", tension: 1, beat: "quiet" },
  })
  const [log, setLog] = useState("Sandbox ready. WASD or joystick to move. E to talk.")
  const [encounter, setEncounter] = useState<string | null>(null)

  const triggers = useMemo(
    () => [
      ...encounterTriggersFromRegionJson(region.regionId, region.triggers),
      ...encounterTriggersFromExploreScenes(region.regionId, region.chunks, scenes),
    ],
    [region.chunks, region.regionId, region.triggers, scenes],
  )

  const onSubmitExploreTurn = useCallback(async (payload: ExploreActionRequest, hint: string) => {
    const verb = payload.action?.verb ?? "inspect"
    const target = payload.action?.target?.id ?? payload.locationId
    setLog(`${verb} ${target}: ${hint}`)
    setStoryMemory((current) => ({
      ...current,
      sandboxLastTurn: { verb, target, hint },
    }))
  }, [])

  useEffect(() => {
    const timer = window.setInterval(() => {
      const probe = (
        window as unknown as { __ELDORIA_WORLD2D__?: { getPlayer?: () => PlayerProbe | null } }
      ).__ELDORIA_WORLD2D__?.getPlayer?.()
      if (!probe) return
      const hit = encounterAtTile(triggers, probe.tileX, probe.tileY)
      setEncounter(hit ? `${hit.enemyId} at ${hit.tileX},${hit.tileY}` : null)
    }, 200)
    return () => window.clearInterval(timer)
  }, [triggers])

  if (!scene) {
    return <p className="p-4 text-sm text-muted-foreground">No explore scene for {region.hubLocationId}.</p>
  }

  return (
    <main className="flex h-[100dvh] flex-col bg-[#0E1420] text-[#F6ECDC]">
      <header className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-3 py-2 text-sm">
        <div>
          <p className="font-serif text-base">Eldoria world sandbox</p>
          <p className="text-xs text-white/70">
            {regionId} · seed {seed} · in-memory · no DB
          </p>
        </div>
        <p className="max-w-xl text-xs text-white/80">{log}</p>
      </header>
      <div className="relative min-h-0 flex-1">
        <WorldView2D
          className="h-full w-full"
          sessionId={`dev-sandbox-${seed}`}
          regionId={regionId}
          scene={scene}
          exploreScenesByLocationId={scenes}
          storyMemory={storyMemory}
          allowMature={false}
          persistProgress={false}
          spawnSeed={seed}
          onSubmitExploreTurn={onSubmitExploreTurn}
        />
        {encounter && (
          <div className="absolute left-3 top-3 z-30 rounded bg-black/75 px-3 py-2 text-sm">
            Local encounter: {encounter}
          </div>
        )}
      </div>
    </main>
  )
}
