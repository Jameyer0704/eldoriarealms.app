/** Who pays for a DM turn. Solo seats bill the actor. Shared tables bill the owner. */
export function billableUserId(input: {
  actorUserId: string
  ownerUserId: string | null
  seatedPlayers: number
}): string {
  if (input.seatedPlayers > 1 && input.ownerUserId) return input.ownerUserId
  return input.actorUserId
}

export function isAnonymousEmail(email: string | null | undefined): boolean {
  return typeof email === "string" && email.endsWith("@anonymous.eldoria")
}