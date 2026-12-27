// PROVISIONAL (Wren, pending Jaden)
// Local-only prototype page for the PROVISIONAL turn-1 hook and hook ferry.
// 404 unless development and ELDORIA_DEV_SANDBOX=1 (same gate as /dev/world2d).
import { notFound } from "next/navigation"
import { isWorld2dDevSandboxEnabled } from "@/lib/world2d/dev-sandbox"
import { HookProtoClient } from "./proto-client"

export const dynamic = "force-dynamic"

export default function HookProtoPage() {
  if (!isWorld2dDevSandboxEnabled()) notFound()
  return <HookProtoClient />
}
