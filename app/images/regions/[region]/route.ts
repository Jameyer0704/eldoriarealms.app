import path from "node:path"
import sharp from "sharp"
import { atlasPainting, localMapPaintings, type MapArea } from "@/lib/game/world-canvas"

// Render the eight panels and the phone atlas once during next build.
// Only the map currently on screen needs to be transferred.
export const dynamic = "force-static"
export const dynamicParams = false

const areas = Object.keys(localMapPaintings) as MapArea[]

export function generateStaticParams() {
  return [...areas.map((area) => ({ region: `${area}.webp` })), { region: atlasPainting.mobileFile }]
}

export async function GET(_request: Request, { params }: { params: Promise<{ region: string }> }) {
  const { region } = await params
  const area = areas.find((id) => `${id}.webp` === region)
  if (!area && region !== atlasPainting.mobileFile) return new Response(null, { status: 404 })

  const tile = area ? localMapPaintings[area] : null
  const sheet = sharp(path.join(process.cwd(), "public", tile?.src ?? atlasPainting.src))
  const image = tile
    ? sheet.extract({ left: tile.column * 768, top: tile.row * 512, width: 768, height: 512 })
    : sheet.resize(768, 512)
  const panel = await image.webp({ quality: 82, effort: 5 }).toBuffer()

  return new Response(new Uint8Array(panel), { headers: { "Content-Type": "image/webp" } })
}
