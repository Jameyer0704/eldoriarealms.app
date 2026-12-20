"use client"

import { RegionMapView } from "@/components/explore/map"
import {
  BATCH03_HARBOR_ROOM,
  BATCH03_MAP_DECOR,
  WorldRoomScene,
  batch03HarborTravelState,
} from "@/components/world"

/** Lyra batch-03 mock mount (no live game APIs). */
export default function WorldRoomMountPage() {
  const travelState = batch03HarborTravelState()
  return (
    <main className="mx-auto flex max-w-[390px] flex-col gap-6 bg-[#0E1420] p-4 text-[#F6ECDC]">
      <h1 className="font-serif text-lg">Lyra batch 03 — world room & map</h1>
      <WorldRoomScene
        {...BATCH03_HARBOR_ROOM}
        mobile
        showArrival
        streaming={false}
        onAction={() => undefined}
        onExit={() => undefined}
      >
        <p className="rounded-xl border border-white/10 bg-white/5 p-3 text-[15px] leading-relaxed text-[#F6ECDC]">
          Lantern light pools on wet planks. The register waits, ink still damp.
        </p>
      </WorldRoomScene>
      <RegionMapView
        state={travelState}
        memory={{ questFlags: { grove_found: true } }}
        layout="embedded"
        nodeDecor={BATCH03_MAP_DECOR}
      />
    </main>
  )
}