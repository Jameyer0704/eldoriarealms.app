export function turnsRemaining(input: { used: number; limit: number | null; credits: number }): number | null {
  if (input.limit === null) return null
  const includedLeft = Math.max(0, input.limit - input.used)
  const credits = Math.max(0, input.credits)
  return includedLeft + credits
}

export function shouldOfferTurnRefill(remaining: number | null): boolean {
  return remaining !== null && remaining <= 2
}