import { getAdultStatus } from "@/app/actions/auth-actions"

export const dynamic = "force-dynamic"

/** GET so the age gate is not queued behind long-running server actions (story streaming). */
export async function GET() {
  const status = await getAdultStatus()
  return Response.json(status, { headers: { "Cache-Control": "no-store" } })
}
