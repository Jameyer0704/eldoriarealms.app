import { restoreWorld2dTextures, snapshotWorld2dTextures } from "@/lib/world2d/render/texture-reuse"

/**
 * Dev-only travel-cover timing. Records performance marks/measures for each
 * door travel so the cover hold can be split into phases:
 *   cover shown -> scene teardown -> new scene create start -> scene ready
 *   (create finished) -> first painted frame -> cover hidden.
 * Exposed as window.__eldoriaTravelTiming and as performance entries named
 * "eldoria-travel:<phase>". No-op in production builds.
 */

export type TravelPhase =
  | "cover-shown"
  | "scene-teardown"
  | "scene-create"
  | "scene-ready"
  | "first-frame"
  | "cover-hidden"

export type TravelTimingRun = {
  id: number
  marks: Partial<Record<TravelPhase, number>>
  /** Milliseconds from the previous recorded phase, and from cover shown. */
  splits: Record<string, number>
  totalMs: number | null
}

export type TravelTimingStore = {
  runs: TravelTimingRun[]
  last: TravelTimingRun | null
}


const PREFIX = "eldoria-travel:"
const ORDER: TravelPhase[] = [
  "cover-shown",
  "scene-teardown",
  "scene-create",
  "scene-ready",
  "first-frame",
  "cover-hidden",
]

function enabled(): boolean {
  return process.env.NODE_ENV !== "production" && typeof window !== "undefined" && typeof performance !== "undefined"
}

function store(): TravelTimingStore {
  const w = window as unknown as { __eldoriaTravelTiming?: TravelTimingStore }
  if (!w.__eldoriaTravelTiming) w.__eldoriaTravelTiming = { runs: [], last: null }
  return w.__eldoriaTravelTiming
}

function summarize(run: TravelTimingRun) {
  const splits: Record<string, number> = {}
  const shown = run.marks["cover-shown"]
  let prev: number | undefined
  let prevName = ""
  for (const phase of ORDER) {
    const t = run.marks[phase]
    if (t === undefined) continue
    if (prev !== undefined) splits[`${prevName}->${phase}`] = Math.round((t - prev) * 10) / 10
    if (shown !== undefined) splits[`cover-shown->${phase}`] = Math.round((t - shown) * 10) / 10
    prev = t
    prevName = phase
  }
  run.splits = splits
  const hidden = run.marks["cover-hidden"]
  run.totalMs = shown !== undefined && hidden !== undefined ? Math.round((hidden - shown) * 10) / 10 : null
}

export function markTravelPhase(phase: TravelPhase): void {
  // Runs in production too: reuse decoded textures across travel remounts.
  if (typeof window !== "undefined" && (phase === "scene-teardown" || phase === "scene-create")) {
    try {
      if (phase === "scene-teardown") snapshotWorld2dTextures()
      else restoreWorld2dTextures()
    } catch {
      /* reuse is an optimisation; loading normally still works */
    }
  }
  if (!enabled()) return
  const s = store()
  const now = performance.now()
  let run = s.last
  if (phase === "cover-shown") {
    run = { id: s.runs.length + 1, marks: {}, splits: {}, totalMs: null }
    s.runs.push(run)
    if (s.runs.length > 40) s.runs.shift()
    s.last = run
  }
  // Ignore teardown/boot marks from the initial page load (no cover yet).
  if (!run || run.marks["cover-hidden"] !== undefined) return
  if (run.marks[phase] !== undefined) return
  run.marks[phase] = now
  try {
    performance.mark(`${PREFIX}${phase}`, { detail: { run: run.id } })
  } catch {
    /* older browsers */
  }
  summarize(run)
  if (phase === "cover-hidden") {
    const shown = run.marks["cover-shown"]
    if (shown !== undefined) {
      try {
        performance.measure(`${PREFIX}total`, { start: shown, end: now, detail: { run: run.id } })
      } catch {
        /* older browsers */
      }
    }
  }
}
