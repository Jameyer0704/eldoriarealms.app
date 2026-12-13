import { NextResponse } from "next/server"
import { sql } from "drizzle-orm"
import { getBuildId } from "@/lib/build-info"

export const dynamic = "force-dynamic"

export async function GET() {
  const buildId = getBuildId()
  try {
    const { db } = await import("@/lib/db/index")
    await db.execute(sql`select 1`)
    return NextResponse.json(
      { ok: true, db: "up", buildId },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      },
    )
  } catch {
    return NextResponse.json(
      { ok: false, db: "down", buildId },
      {
        status: 503,
        headers: {
          "Cache-Control": "no-store",
        },
      },
    )
  }
}