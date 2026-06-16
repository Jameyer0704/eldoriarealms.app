// Pure decision for what leaving a game session does. Lives outside the
// "use server" action module (whose exports must all be async) so it can be
// unit-tested directly. The data-loss-sensitive rule: an owner leaving a
// populated multiplayer campaign must NEVER destroy it (host migration).

export type LeaveOutcome = "delete" | "transfer" | "abandon"

export function resolveLeaveAction(opts: {
  isOwner: boolean
  maxPlayers: number
  otherMemberCount: number
}): LeaveOutcome {
  if (!opts.isOwner) return "abandon"
  if (opts.maxPlayers > 1 && opts.otherMemberCount > 0) return "transfer"
  return "delete"
}
