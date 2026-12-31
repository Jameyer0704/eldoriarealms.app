"use client"

import { useEffect, useMemo, useState, type CSSProperties } from "react"
import { createPortal } from "react-dom"
import { WorldCanvas } from "@/components/world3d/WorldCanvas"
import type { InteractTarget, TimeOfDay, Weather } from "@/lib/world3d/types"
import { HARBOR_GREYBOX_ACTORS, HARBOR_GREYBOX_LEVEL } from "./harbor-greybox"

const TIMES: TimeOfDay[] = ["dawn", "day", "dusk", "night"]
const WEATHERS: Weather[] = ["clear", "fog", "rain", "storm"]

export function WorldDemo({
  initialTime,
  initialWeather,
  initialQuality = "auto",
}: {
  initialTime: TimeOfDay
  initialWeather: Weather
  initialQuality?: "low" | "medium" | "high" | "auto"
}) {
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>(initialTime)
  const [weather, setWeather] = useState<Weather>(initialWeather)
  const [log, setLog] = useState("Walk the quay. Tap a lantern, an NPC, or the tide register.")
  const actors = useMemo(() => HARBOR_GREYBOX_ACTORS, [])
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
        level={HARBOR_GREYBOX_LEVEL}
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
