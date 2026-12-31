"use client"

import { useEffect, useMemo, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { WorldCanvas } from "@/components/world3d/WorldCanvas"
import { requireLevelDef } from "@/lib/world3d/levels/catalog"
import type { ActorSpec, InteractTarget, TimeOfDay, Weather } from "@/lib/world3d/types"
import { HARBOR_GREYBOX_ACTORS, HARBOR_GREYBOX_LEVEL } from "./harbor-greybox"

const HARBOR_LEVEL = requireLevelDef("loc-harbor-docks")

const HARBOR_ACTORS: ActorSpec[] = [
  {
    id: "player",
    kind: "player",
    modelId: "player.fighter",
    displayName: "You",
    position: HARBOR_LEVEL.spawn,
    facing: 0.2,
  },
  {
    id: "ysra-venn",
    kind: "npc",
    modelId: "npc.ysra",
    displayName: "Ysra Venn",
    position: [-8.4, 0, 6.6],
    facing: 0.6,
  },
  {
    id: "orren-vale",
    kind: "npc",
    modelId: "npc.orren",
    displayName: "Orren Vale",
    position: [6.8, 0, -3.6],
    facing: -2.2,
  },
  {
    id: "corwin-tamsell",
    kind: "npc",
    modelId: "npc.townsfolk.merchant",
    displayName: "Corwin Tamsell",
    position: [-5.4, 0, 1.2],
    facing: 1.1,
  },
  {
    id: "nerissa-tide",
    kind: "npc",
    modelId: "npc.nerissa_tide",
    displayName: "Nerissa Tide",
    position: [5.2, 0, 5.4],
    facing: -2.4,
  },
]

const TIMES: TimeOfDay[] = ["dawn", "day", "dusk", "night"]
const WEATHERS: Weather[] = ["clear", "fog", "rain", "storm"]

export function WorldDemo({
  initialTime,
  initialWeather,
  initialQuality = "auto",
  greybox = false,
}: {
  initialTime: TimeOfDay
  initialWeather: Weather
  initialQuality?: "low" | "medium" | "high" | "auto"
  greybox?: boolean
}) {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(initialTime)
  const [weather, setWeather] = useState<Weather>(initialWeather)
  const [log, setLog] = useState("Walk the quay. Tap a lantern, an NPC, or the tide register.")
  const level = greybox ? HARBOR_GREYBOX_LEVEL : HARBOR_LEVEL
  const actors = useMemo(() => (greybox ? HARBOR_GREYBOX_ACTORS : HARBOR_ACTORS), [greybox])
  const [mounted, setMounted] = useState(false)
  useEffect(() => setMounted(true), [])

  function onInteract(target: InteractTarget) {
    if (target.type === "actor") setLog(`Arrived: talk to ${target.actor.displayName}`)
    else if (target.type === "hotspot") setLog(`Arrived: ${target.hotspot.label}`)
    else setLog(`Arrived: ${target.exit.label}`)
  }

  if (!mounted) return null

  return createPortal(
    <div
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100vw",
        height: "100dvh",
        zIndex: 200,
        background: "#0b1220",
        color: "#f6ecdc",
        fontFamily: "Georgia, serif",
      }}
    >
      <div style={{ position: "absolute", inset: 0 }}>
      <WorldCanvas
        level={level}
        actors={actors}
        timeOfDay={timeOfDay}
        weather={weather}
        quality={initialQuality}
        showPerfHud
        onInteract={onInteract}
        onExit={(exit) => setLog(`Exit reached: ${exit.label} → ${exit.toLocationId}`)}
      />
      </div>
      <div
        style={{
          position: "absolute",
          top: 12,
          right: 12,
          zIndex: 6,
          display: "flex",
          flexDirection: "column",
          gap: 8,
          alignItems: "flex-end",
        }}
      >
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {TIMES.map((t) => (
            <button key={t} type="button" onClick={() => setTimeOfDay(t)} style={chip(timeOfDay === t)}>
              {t}
            </button>
          ))}
        </div>
        <div style={{ display: "flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {WEATHERS.map((w) => (
            <button key={w} type="button" onClick={() => setWeather(w)} style={chip(weather === w)}>
              {w}
            </button>
          ))}
        </div>
        <div
          data-testid="world3d-interact-log"
          style={{
            maxWidth: 280,
            padding: "8px 10px",
            borderRadius: 8,
            background: "rgba(10,14,24,0.72)",
            border: "1px solid rgba(242,190,114,0.28)",
            fontSize: 13,
          }}
        >
          {log}
        </div>
      </div>
    </div>,
    document.body,
  )
}

function chip(active: boolean): CSSProperties {
  return {
    border: "1px solid rgba(242,190,114,0.35)",
    background: active ? "rgba(242,190,114,0.9)" : "rgba(10,14,24,0.7)",
    color: active ? "#1a1208" : "#f6ecdc",
    borderRadius: 999,
    padding: "4px 10px",
    fontSize: 12,
    cursor: "pointer",
  }
}
