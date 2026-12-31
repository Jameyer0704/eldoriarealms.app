"use client"

import { useMemo, useState } from "react"
import { SceneStage } from "@/components/stage/scene-stage"
import type { SceneStageSpeaker } from "@/components/stage/types"
import {
  STAGE_LOCATION_LABELS,
  STAGE_LOCATION_SLUGS,
  type StageLocationSlug,
} from "@/lib/art/stage-catalog"
import type { StageHotspotInput } from "@/lib/art/stage-hotspots"
import type { TimeOfDay } from "@/lib/art/eldoria-plates"
import styles from "./stage-demo.module.css"

const TIMES: TimeOfDay[] = ["morning", "dusk", "night"]
const WEATHERS = ["clear", "rain"] as const

const SPEAKERS: SceneStageSpeaker[] = [
  { id: "nerissa-solis", name: "Nerissa Solis", mood: "warm" },
  { id: "orren-vale", name: "Orren Vale", mood: "neutral" },
  { id: "ysra-venn", name: "Ysra Venn", mood: "guarded" },
  { id: "cael-maren", name: "Lord Cael Maren", mood: "hurt" },
  { id: "kael-thornmantle", name: "Kael Thornmantle", mood: "warm" },
]

const DEMO_HOTSPOTS: Record<StageLocationSlug, StageHotspotInput[]> = {
  "harbor-docks": [
    { id: "talk-nerissa", label: "Nerissa", kind: "npc", x: 0.68, y: 0.58 },
    { id: "tide-register", label: "Tide register", kind: "inspect", x: 0.5, y: 0.46 },
    { id: "salt-market", label: "Salt Market", kind: "exit", x: 0.4, y: 0.7 },
    { id: "lantern-lark", label: "Lantern & Lark", kind: "exit", x: 0.82, y: 0.4 },
  ],
  "lantern-and-lark": [
    { id: "hearth", label: "Hearth", kind: "inspect", x: 0.78, y: 0.62 },
    { id: "bar", label: "Bar", kind: "hotspot", x: 0.28, y: 0.52 },
    { id: "docks", label: "Harbor Docks", kind: "exit", x: 0.52, y: 0.38 },
  ],
  "moon-garden": [
    { id: "fountain", label: "Fountain", kind: "inspect", x: 0.5, y: 0.58 },
    { id: "roses", label: "Moon roses", kind: "hotspot", x: 0.24, y: 0.7 },
    { id: "manor", label: "Maren Manor", kind: "exit", x: 0.76, y: 0.46 },
  ],
  "tide-observatory": [
    { id: "lens", label: "Tide lens", kind: "inspect", x: 0.5, y: 0.42 },
    { id: "orrery", label: "Orrery", kind: "hotspot", x: 0.3, y: 0.6 },
    { id: "docks", label: "Harbor Docks", kind: "exit", x: 0.74, y: 0.68 },
  ],
  "salt-market": [
    { id: "stall", label: "Spice stall", kind: "hotspot", x: 0.28, y: 0.58 },
    { id: "brazier", label: "Brazier", kind: "inspect", x: 0.7, y: 0.66 },
    { id: "docks", label: "Harbor Docks", kind: "exit", x: 0.5, y: 0.78 },
    { id: "archive", label: "Salt Archive", kind: "exit", x: 0.82, y: 0.4 },
  ],
  "maren-manor": [
    { id: "cael", label: "Lord Cael", kind: "npc", x: 0.42, y: 0.52 },
    { id: "gate", label: "Cliff gate", kind: "inspect", x: 0.72, y: 0.7 },
    { id: "garden", label: "Moon Garden", kind: "exit", x: 0.22, y: 0.64 },
  ],
  "moonpetal-grove": [
    { id: "petals", label: "Moonpetals", kind: "inspect", x: 0.48, y: 0.62 },
    { id: "path", label: "Grove path", kind: "hotspot", x: 0.3, y: 0.74 },
    { id: "rivervale", label: "Rivervale", kind: "exit", x: 0.72, y: 0.44, locked: true },
  ],
  "salt-archive": [
    { id: "stacks", label: "Salt stacks", kind: "inspect", x: 0.34, y: 0.5 },
    { id: "desk", label: "Reading desk", kind: "hotspot", x: 0.58, y: 0.62 },
    { id: "market", label: "Salt Market", kind: "exit", x: 0.76, y: 0.7 },
  ],
}

export function StageDemo() {
  const [location, setLocation] = useState<StageLocationSlug>("harbor-docks")
  const [timeOfDay, setTimeOfDay] = useState<TimeOfDay>("dusk")
  const [weather, setWeather] = useState<(typeof WEATHERS)[number]>("clear")
  const [speakerId, setSpeakerId] = useState(SPEAKERS[0]!.id)
  const [mood, setMood] = useState("warm")
  const [banner, setBanner] = useState(false)
  const [collapsed, setCollapsed] = useState(false)
  const [combat, setCombat] = useState(false)
  const [unknown, setUnknown] = useState(false)
  const [lastHotspot, setLastHotspot] = useState("None yet")

  const speaker = useMemo(() => {
    const base = SPEAKERS.find((row) => row.id === speakerId) ?? SPEAKERS[0]!
    return { ...base, mood }
  }, [speakerId, mood])

  const locationId = unknown ? "loc_lantern_bridge" : `loc_${location.replaceAll("-", "_")}`

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>WS-2 · Illustrated Scene Stage</p>
        <h1>Eldoria stage demo</h1>
        <p>
          Painted plates, rain and lantern overlays, speaking portraits, and reachable exits.
          Unknown rooms fall back to shipped art.
        </p>
      </header>

      <div className={styles.controls}>
        <label>
          Location
          <select value={location} onChange={(event) => setLocation(event.target.value as StageLocationSlug)}>
            {STAGE_LOCATION_SLUGS.map((slug) => (
              <option key={slug} value={slug}>
                {STAGE_LOCATION_LABELS[slug]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Time
          <select value={timeOfDay} onChange={(event) => setTimeOfDay(event.target.value as TimeOfDay)}>
            {TIMES.map((time) => (
              <option key={time} value={time}>
                {time}
              </option>
            ))}
          </select>
        </label>
        <label>
          Weather
          <select
            value={weather}
            onChange={(event) => setWeather(event.target.value as (typeof WEATHERS)[number])}
          >
            {WEATHERS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label>
          Speaker
          <select value={speakerId} onChange={(event) => setSpeakerId(event.target.value)}>
            {SPEAKERS.map((row) => (
              <option key={row.id} value={row.id}>
                {row.name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Mood
          <select value={mood} onChange={(event) => setMood(event.target.value)}>
            {["neutral", "warm", "guarded", "hurt"].map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={banner} onChange={(event) => setBanner(event.target.checked)} />
          Banner layout
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={combat} onChange={(event) => setCombat(event.target.checked)} />
          Combat slot
        </label>
        <label className={styles.check}>
          <input type="checkbox" checked={unknown} onChange={(event) => setUnknown(event.target.checked)} />
          Unknown slug fallback
        </label>
      </div>

      <p className={styles.status} data-testid="stage-demo-status">
        Last hotspot: {lastHotspot}
      </p>

      <div className={banner ? styles.phoneFrame : styles.desktopFrame} data-testid="stage-demo-featured">
        <SceneStage
          locationId={locationId}
          timeOfDay={timeOfDay}
          weather={weather}
          speaker={speaker}
          hotspots={DEMO_HOTSPOTS[location]}
          layout={banner ? "banner" : "stage"}
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((value) => !value)}
          onHotspot={setLastHotspot}
          combat={
            combat
              ? { name: "Harbor Warden Korr", enemyId: "korr", hp: 27, maxHp: 40 }
              : null
          }
        />
      </div>

      <section className={styles.matrix} aria-label="Every location, time, and weather">
        {STAGE_LOCATION_SLUGS.map((slug) => (
          <article key={slug} className={styles.row}>
            <h2>{STAGE_LOCATION_LABELS[slug]}</h2>
            <div className={styles.grid}>
              {TIMES.flatMap((time) =>
                WEATHERS.map((climate) => (
                  <figure key={`${slug}-${time}-${climate}`} className={styles.cell}>
                    <SceneStage
                      locationId={slug}
                      timeOfDay={time}
                      weather={climate}
                      speaker={
                        slug === "harbor-docks"
                          ? { id: "nerissa-solis", name: "Nerissa Solis", mood: "neutral" }
                          : null
                      }
                      hotspots={DEMO_HOTSPOTS[slug].slice(0, 3)}
                      motion="static"
                    />
                    <figcaption>
                      {time} · {climate}
                    </figcaption>
                  </figure>
                )),
              )}
            </div>
          </article>
        ))}
      </section>
    </div>
  )
}
