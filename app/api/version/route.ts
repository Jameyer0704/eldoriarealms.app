import { NextResponse } from "next/server"
import { getBuildId } from "@/lib/build-info"

export const dynamic = "force-dynamic"

export async function GET() {
  const buildId = getBuildId()
  return NextResponse.json(
    { buildId },
    {
      headers: {
        "Cache-Control": "no-store, max-age=0",
      },
    },
  )
}