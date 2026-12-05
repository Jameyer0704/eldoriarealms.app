/**
 * Cost floor for Eldoria's AI turns.
 *
 * Text model: grok-4.20-0309-non-reasoning (lib/ai/provider.ts).
 * xAI list price, short context, global cluster, confirmed December 2026:
 *   input $1.25 / 1M tokens, output $2.50 / 1M tokens.
 *   https://docs.x.ai/developers/pricing
 * Cached input is $0.20 / 1M. This estimate does not assume cache hits.
 * The US regional endpoint bills 1.1× these rates; this estimate uses global.
 *
 * A billed turn is one player action. The DM prompt (rules, party, capped
 * history) is planned at 8,000 input tokens. Output is capped at 600 tokens
 * and planned at 450. Many actions request a dice roll, and that follow-up is
 * a second model call that does not consume a second quota turn. Summaries and
 * the occasional retry are folded into 1.7 model calls per billed turn.
 *
 * Scene images (grok-imagine-image) are $0.02 each. Voice is $15 / 1M
 * characters, about $0.02–$0.04 for one narration. Those surfaces spend 2
 * quota units so a plan that survives full text usage also survives media.
 */

export const XAI_INPUT_USD_PER_MILLION = 1.25
export const XAI_OUTPUT_USD_PER_MILLION = 2.5

/** Planning assumptions. Raise these if production token logs run hotter. */
export const ESTIMATED_INPUT_TOKENS_PER_CALL = 8_000
export const ESTIMATED_OUTPUT_TOKENS_PER_CALL = 450
export const MODEL_CALLS_PER_BILLED_TURN = 1.7

/** Stripe card pricing used only as a floor check, not as a charge. */
export const STRIPE_PERCENT_FEE = 0.029
export const STRIPE_FIXED_FEE_USD = 0.3

export function estimatedUsdPerModelCall(): number {
  const input = (ESTIMATED_INPUT_TOKENS_PER_CALL / 1_000_000) * XAI_INPUT_USD_PER_MILLION
  const output = (ESTIMATED_OUTPUT_TOKENS_PER_CALL / 1_000_000) * XAI_OUTPUT_USD_PER_MILLION
  return input + output
}

/** Estimated xAI cost of one quota turn, before Stripe fees. */
export function estimatedUsdPerTurn(): number {
  return estimatedUsdPerModelCall() * MODEL_CALLS_PER_BILLED_TURN
}

export function netAfterStripeFees(priceUsd: number): number {
  return priceUsd - (priceUsd * STRIPE_PERCENT_FEE + STRIPE_FIXED_FEE_USD)
}

/**
 * True when selling `turns` units at `priceUsd` still clears estimated xAI
 * cost after Stripe's card fee, even if the buyer uses the whole allowance.
 */
export function allowanceStaysAboveCost(priceUsd: number, turns: number): boolean {
  if (turns <= 0) return priceUsd > STRIPE_FIXED_FEE_USD
  return netAfterStripeFees(priceUsd) > turns * estimatedUsdPerTurn()
}
