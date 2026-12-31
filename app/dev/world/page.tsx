import type { Metadata } from "next"
import { notFound } from "next/navigation"
import type { TimeOfDay, Weather } from "@/lib/world3d/types"
import { WorldDemo } from "./world-demo"

export const metadata: Metadata = {
  title: "World 3D engine",
  robots: { index: false, follow: false },
}

const TIMES = new Set<TimeOfDay>(["dawn", "day", "dusk", "night"])
const WEATHERS = new Set<Weather>(["clear", "fog", "rain", "storm"])

function first(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value
}

/** Local 3D engine sandbox. Production builds 404. */
export default async function DevWorldPage({
  searchParams,
}: {
  searchParams: Promise<{
    time?: string | string[]
    weather?: string | string[]
    quality?: string | string[]
    scene?: string | string[]
  }>
}) {
  if (process.env.NODE_ENV === "production") notFound()
  const query = await searchParams
  const timeRaw = first(query.time)
  const weatherRaw = first(query.weather)
  const qualityRaw = first(query.quality)
  const sceneRaw = first(query.scene)
  const initialTime = TIMES.has(timeRaw as TimeOfDay) ? (timeRaw as TimeOfDay) : "dusk"
  const initialWeather = WEATHERS.has(weatherRaw as Weather) ? (weatherRaw as Weather) : "clear"
  const initialQuality =
    qualityRaw === "low" || qualityRaw === "medium" || qualityRaw === "high" || qualityRaw === "auto"
      ? qualityRaw
      : "auto"
  return (
    <WorldDemo
      initialTime={initialTime}
      initialWeather={initialWeather}
      initialQuality={initialQuality}
      greybox={sceneRaw === "greybox"}
    />
  )
}
