"use server"

import { revalidatePath } from "next/cache"
import { requireAccountUser } from "@/lib/auth"
import { writeMatureOptIn } from "@/lib/mature/mature-opt-in"

export async function setMatureOptIn(
  enabled: boolean,
  attestationAccepted?: boolean,
): Promise<{ ok: true; enabled: boolean } | { ok: false; code: string }> {
  const { id: userId } = await requireAccountUser()
  const result = await writeMatureOptIn(userId, enabled, { attestationAccepted })
  if (result.ok) revalidatePath("/account")
  return result
}