import { aliasLocationId } from "@/lib/game/location-id"

export const MAP_DRAWER_PHONE = { width: 390, height: 844 } as const
export const MAP_DRAWER_DESKTOP = { width: 1280, height: 800 } as const

/** Painted atlas used as the chart backdrop. Pin anchors are fractions of this image. */
export const MAP_ATLAS = { width: 1536, height: 1024 } as const

/** Fixed chrome so label boxes match the drawer at 390×844. */
export const MAP_DRAWER_CHROME = {
  padX: 12,
  padTop: 10,
  header: 54,
  legend: 40,
  footer: 132,
  padBottom: 10,
} as const

export type MapLayoutBox = {
  id: string
  x: number
  y: number
  width: number
  height: number
}

export type MapPlacedNode = {
  id: string
  label: string
  pin: MapLayoutBox
  labelBox: MapLayoutBox
}

export type MapDrawerLayout = {
  width: number
  height: number
  chart: { x: number; y: number; width: number; height: number }
  nodes: MapPlacedNode[]
}

const LABEL_H = 28
const LABEL_H_WRAP = 34
const LABEL_GAP = 4
const EDGE = 16
const NARROW_LABEL_W = 108

/**
 * Landmark anchors on `/images/eldoria-painted-atlas.webp`.
 * Harbor places sit on the quay, market, tavern, archive, manor, and dome.
 * Rivervale rooms cluster on the lantern bridge and the river town beyond it.
 */
const ATLAS_ANCHORS: Record<string, { u: number; v: number }> = {
  loc_tide_observatory: { u: 0.17, v: 0.37 },
  loc_moon_garden: { u: 0.16, v: 0.7 },
  loc_moonpetal_grove: { u: 0.24, v: 0.62 },
  loc_nerissa_reef_shrine: { u: 0.1, v: 0.86 },
  loc_ysras_cove: { u: 0.28, v: 0.9 },
  loc_salt_market: { u: 0.4, v: 0.36 },
  loc_lantern_bridge: { u: 0.47, v: 0.44 },
  loc_maren_manor: { u: 0.58, v: 0.38 },
  loc_rivervale_priory: { u: 0.36, v: 0.28 },
  loc_tarnished_flagon: { u: 0.4, v: 0.5 },
  loc_cider_cellar: { u: 0.34, v: 0.54 },
  loc_rivervale_quays: { u: 0.54, v: 0.52 },
  loc_hesk_orchard: { u: 0.68, v: 0.48 },
  loc_lantern_lark: { u: 0.46, v: 0.68 },
  loc_salt_archive: { u: 0.64, v: 0.66 },
  loc_harbor_docks: { u: 0.56, v: 0.86 },
  loc_harbor_vaults: { u: 0.48, v: 0.92 },
}

/** Conservative label width for Plus Jakarta Sans at 12px, including pill padding. */
export function estimateMapLabelWidth(label: string): number {
  return Math.ceil(label.trim().length * 7.6) + 20
}

/** Phone charts wrap long names so each label stays beside its own pin. */
export function mapLabelMetrics(
  label: string,
  chartWidth: number,
): { width: number; height: number } {
  const raw = Math.max(68, estimateMapLabelWidth(label))
  if (chartWidth >= 420 || raw <= NARROW_LABEL_W) {
    return { width: Math.min(raw, Math.max(72, chartWidth - 8)), height: LABEL_H }
  }
  return {
    width: Math.min(NARROW_LABEL_W, Math.max(72, chartWidth - 8)),
    height: LABEL_H_WRAP,
  }
}

export function mapChartRect(viewport: { width: number; height: number }) {
  const chrome = MAP_DRAWER_CHROME
  const width = Math.max(240, viewport.width)
  const height = Math.max(420, viewport.height)
  const used =
    chrome.padTop + chrome.header + chrome.legend + chrome.footer + chrome.padBottom
  return {
    x: chrome.padX,
    y: chrome.padTop + chrome.header + chrome.legend,
    width: Math.max(200, width - chrome.padX * 2),
    height: Math.max(200, height - used),
  }
}

function graphKey(id: string): string {
  return aliasLocationId(id) ?? id
}

function anchorFor(id: string, index: number): { u: number; v: number } {
  const known = ATLAS_ANCHORS[graphKey(id)]
  if (known) return known
  return {
    u: 0.22 + (index % 4) * 0.18,
    v: 0.24 + Math.floor(index / 4) * 0.18,
  }
}

/** Map an atlas fraction through CSS `center / cover` into chart pixels. */
export function atlasPointToChart(
  u: number,
  v: number,
  chart: { width: number; height: number },
): { x: number; y: number } {
  const scale = Math.max(chart.width / MAP_ATLAS.width, chart.height / MAP_ATLAS.height)
  const displayedW = MAP_ATLAS.width * scale
  const displayedH = MAP_ATLAS.height * scale
  const offsetX = (chart.width - displayedW) / 2
  const offsetY = (chart.height - displayedH) / 2
  return {
    x: offsetX + u * displayedW,
    y: offsetY + v * displayedH,
  }
}

function clamp(value: number, min: number, max: number): number {
  if (max < min) return min
  return Math.min(max, Math.max(min, value))
}

function overlapArea(a: MapLayoutBox, b: MapLayoutBox): number {
  const x = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x))
  const y = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
  return x * y
}

function pinSizeFor(chart: { width: number; height: number }, count: number): number {
  if (count > 10 || chart.height < 420 || chart.width < 340) return 30
  return 36
}

function separatePins(
  pins: Array<{ id: string; x: number; y: number; size: number }>,
  chart: { x: number; y: number; width: number; height: number },
  spread: number,
) {
  for (let iter = 0; iter < 80; iter++) {
    let moved = false
    for (let i = 0; i < pins.length; i++) {
      for (let j = i + 1; j < pins.length; j++) {
        const a = pins[i]!
        const b = pins[j]!
        const dx = b.x - a.x
        const dy = b.y - a.y
        const dist = Math.hypot(dx, dy) || 0.01
        const need = Math.max((a.size + b.size) / 2 + 10, spread)
        if (dist >= need) continue
        const push = (need - dist) / 2
        const nx = dx / dist
        const ny = dy / dist
        a.x -= nx * push
        a.y -= ny * push
        b.x += nx * push
        b.y += ny * push
        moved = true
      }
    }
    for (const pin of pins) {
      const half = pin.size / 2
      pin.x = clamp(pin.x, chart.x + EDGE + half, chart.x + chart.width - EDGE - half)
      pin.y = clamp(pin.y, chart.y + EDGE + half, chart.y + chart.height - EDGE - half)
    }
    if (!moved) break
  }
}

function labelFits(
  box: MapLayoutBox,
  pin: MapLayoutBox,
  blockers: MapLayoutBox[],
): boolean {
  if (overlapArea(box, pin) > 0) return false
  return blockers.every((blocker) => !mapBoxesOverlap(box, blocker, 2))
}

/** Nearest free label slot around a pin. Prefers directly below, then above. */
function nearerOwnPin(
  box: MapLayoutBox,
  pin: MapLayoutBox,
  pins: readonly MapLayoutBox[],
): boolean {
  const lx = box.x + box.width / 2
  const ly = box.y + box.height / 2
  const own = Math.hypot(lx - (pin.x + pin.width / 2), ly - (pin.y + pin.height / 2))
  for (const other of pins) {
    if (other.id === pin.id) continue
    const dist = Math.hypot(lx - (other.x + other.width / 2), ly - (other.y + other.height / 2))
    if (dist + 2 < own) return false
  }
  return true
}

function placeLabel(
  pin: MapLayoutBox,
  labelW: number,
  labelH: number,
  chart: { x: number; y: number; width: number; height: number },
  blockers: MapLayoutBox[],
  pins: readonly MapLayoutBox[],
): MapLayoutBox {
  const cx = pin.x + pin.width / 2
  const cy = pin.y + pin.height / 2
  const minX = chart.x + 2
  const maxX = chart.x + chart.width - labelW - 2
  const minY = chart.y + 2
  const maxY = chart.y + chart.height - labelH - 2

  const preferred = [
    { x: cx - labelW / 2, y: pin.y + pin.height + LABEL_GAP, bias: 0 },
    { x: cx - labelW / 2, y: pin.y - LABEL_GAP - labelH, bias: 8 },
    { x: pin.x + pin.width + LABEL_GAP, y: cy - labelH / 2, bias: 16 },
    { x: pin.x - LABEL_GAP - labelW, y: cy - labelH / 2, bias: 16 },
  ]

  let bestBox: MapLayoutBox | null = null
  let bestScore = Number.POSITIVE_INFINITY
  const consider = (x: number, y: number, bias: number, requireOwn: boolean) => {
    const box: MapLayoutBox = {
      id: `${pin.id}:label`,
      x: clamp(x, minX, maxX),
      y: clamp(y, minY, maxY),
      width: labelW,
      height: labelH,
    }
    if (!labelFits(box, pin, blockers)) return
    if (requireOwn && !nearerOwnPin(box, pin, pins)) return
    const dx = box.x + labelW / 2 - cx
    const dy = box.y + labelH / 2 - cy
    const score = Math.hypot(dx, dy) + bias
    if (score < bestScore) {
      bestScore = score
      bestBox = box
    }
  }

  for (const spot of preferred) consider(spot.x, spot.y, spot.bias, false)
  if (bestBox) return bestBox

  for (let radius = 36; radius <= 120; radius += 8) {
    for (let y = cy - radius; y <= cy + radius; y += 4) {
      for (let x = cx - radius; x <= cx + radius; x += 4) {
        consider(x - labelW / 2, y - labelH / 2, 20, true)
      }
    }
    if (bestBox) return bestBox
  }

  for (let y = minY; y <= maxY; y += 4) {
    for (let x = minX; x <= maxX; x += 4) {
      consider(x, y, 40, false)
    }
  }

  if (bestBox) return bestBox
  return {
    id: `${pin.id}:label`,
    x: clamp(cx - labelW / 2, minX, maxX),
    y: clamp(pin.y + pin.height + LABEL_GAP, minY, maxY),
    width: labelW,
    height: labelH,
  }
}

function placeNodes(
  places: readonly { id: string; label: string }[],
  chart: { x: number; y: number; width: number; height: number },
): MapPlacedNode[] {
  const pinSize = pinSizeFor(chart, places.length)
  const pins = places.map((place, index) => {
    const anchor = anchorFor(place.id, index)
    const point = atlasPointToChart(anchor.u, anchor.v, chart)
    return {
      id: place.id,
      label: place.label,
      x: chart.x + point.x,
      y: chart.y + point.y,
      size: pinSize,
    }
  })

  const spread = chart.width < 420 ? 58 : chart.width < 760 ? 70 : 82
  separatePins(pins, chart, spread)

  const pinBoxes = new Map<string, MapLayoutBox>()
  for (const pin of pins) {
    pinBoxes.set(pin.id, {
      id: `${pin.id}:pin`,
      x: pin.x - pin.size / 2,
      y: pin.y - pin.size / 2,
      width: pin.size,
      height: pin.size,
    })
  }

  // Longest names choose a slot first so short names can fill the gaps.
  const ordered = [...pins].sort(
    (a, b) =>
      mapLabelMetrics(b.label, chart.width).width - mapLabelMetrics(a.label, chart.width).width ||
      a.y - b.y,
  )
  const placed = new Map<string, MapPlacedNode>()
  const labelBlockers: MapLayoutBox[] = []
  const allPins = [...pinBoxes.values()]

  for (const pin of ordered) {
    const pinBox = pinBoxes.get(pin.id)!
    const metrics = mapLabelMetrics(pin.label, chart.width)
    const labelBox = placeLabel(
      pinBox,
      metrics.width,
      metrics.height,
      chart,
      [...allPins, ...labelBlockers],
      allPins,
    )
    placed.set(pin.id, { id: pin.id, label: pin.label, pin: pinBox, labelBox })
    labelBlockers.push(labelBox)
  }

  return places.map((place) => placed.get(place.id)!).filter(Boolean)
}

/** Lay pins out inside a measured chart. Coordinates are relative to the chart. */
export function layoutMapChart(
  places: readonly { id: string; label: string }[],
  chartSize: { width: number; height: number },
): MapDrawerLayout {
  const chart = {
    x: 0,
    y: 0,
    width: Math.max(200, chartSize.width),
    height: Math.max(180, chartSize.height),
  }
  return {
    width: chart.width,
    height: chart.height,
    chart,
    nodes: placeNodes(places, chart),
  }
}

/**
 * Place every visible pin and its label inside the drawer.
 * Pins follow the painted atlas; labels are shifted until they no longer overlap.
 */
export function layoutMapDrawer(
  places: readonly { id: string; label: string }[],
  viewport: { width: number; height: number } = MAP_DRAWER_PHONE,
): MapDrawerLayout {
  const width = viewport.width
  const height = viewport.height
  const chart = mapChartRect({ width, height })
  return { width, height, chart, nodes: placeNodes(places, chart) }
}

export function mapBoxesOverlap(a: MapLayoutBox, b: MapLayoutBox, gap = 1): boolean {
  return !(
    a.x + a.width + gap <= b.x ||
    b.x + b.width + gap <= a.x ||
    a.y + a.height + gap <= b.y ||
    b.y + b.height + gap <= a.y
  )
}

export function boxInside(
  box: MapLayoutBox,
  bounds: { x: number; y: number; width: number; height: number },
): boolean {
  return (
    box.x >= bounds.x - 0.5 &&
    box.y >= bounds.y - 0.5 &&
    box.x + box.width <= bounds.x + bounds.width + 0.5 &&
    box.y + box.height <= bounds.y + bounds.height + 0.5
  )
}

/** Label-vs-label and label-vs-other-pin collisions. */
export function overlappingMapLabels(layout: MapDrawerLayout): Array<[string, string]> {
  const hits: Array<[string, string]> = []
  const nodes = layout.nodes
  for (let i = 0; i < nodes.length; i++) {
    const a = nodes[i]!
    for (let j = i + 1; j < nodes.length; j++) {
      const b = nodes[j]!
      if (mapBoxesOverlap(a.labelBox, b.labelBox)) hits.push([a.id, b.id])
      if (mapBoxesOverlap(a.labelBox, b.pin)) hits.push([`${a.id}:label`, `${b.id}:pin`])
      if (mapBoxesOverlap(b.labelBox, a.pin)) hits.push([`${b.id}:label`, `${a.id}:pin`])
    }
  }
  return hits
}
