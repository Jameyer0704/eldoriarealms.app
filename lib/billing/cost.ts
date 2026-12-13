/**
 * Worst-case AI cost floor for Eldoria plans and packs.
 *
 * Models (see lib/ai/provider.ts):
 * - PG-13 narration: xAI grok-4.20-0309-non-reasoning — input $1.25/1M, output $2.50/1M.
 * - PG-13 failover: OpenRouter deepseek/deepseek-v4-flash — $0.09/$0.18 per 1M.
 * - Mature narration: Venice cognitivecomputations/dolphin-mistral-24b-venice — $0.20/$0.90 per 1M.
 * - Summaries: Llama 3.1 8B — $0.05/$0.08 per 1M.
 * - Scene/portrait art: Gemini 2.5 Flash Image — ~$0.03 per image (+ a short prompt call).
 *
 * A billed **turn** is one player action. Prompt history is capped; output is capped at 280 tokens
 * (~60–120 words). Plan on 8,000 input + 200 output tokens per model call, ×1.7 calls/turn
 * (dice follow-up does not bill a second turn). Worst-case pricing uses xAI rates (not failover).
 *
 * Retail rule: after Stripe card fees (2.9% + $0.30), net revenue must be ≥ {@link COST_MARGIN_MULTIPLIER}×
 * worst-case monthly AI cost for a user who spends every included turn and every included image.
 */

/** 1 USD = 100_000_000 microcents (shared with audit log `estimated_cost_microcents`). */
export const USD_MICROCENTS = 100_000_000

export const XAI_INPUT_USD_PER_MILLION = 1.25
export const XAI_OUTPUT_USD_PER_MILLION = 2.5
export const VENICE_INPUT_USD_PER_MILLION = 0.2
export const VENICE_OUTPUT_USD_PER_MILLION = 0.9
export const IMAGE_USD_EACH = 0.03
export const IMAGE_PROMPT_INPUT_TOKENS = 600
export const IMAGE_PROMPT_OUTPUT_TOKENS = 120
export const SUMMARY_INPUT_TOKENS = 2_500
export const SUMMARY_OUTPUT_TOKENS = 400
export const SUMMARY_USD_INPUT_PER_MILLION = 0.05
export const SUMMARY_USD_OUTPUT_PER_MILLION = 0.08

export const ESTIMATED_INPUT_TOKENS_PER_TURN_CALL = 8_000
export const ESTIMATED_OUTPUT_TOKENS_PER_TURN_CALL = 200
export const MODEL_CALLS_PER_BILLED_TURN = 1.7
/** Planning blend: mostly PG-13 xAI, some mature Venice on worst-case spreadsheets. */
export const MATURE_TURN_FRACTION_WORST_CASE = 0.25

export const STRIPE_PERCENT_FEE = 0.029
export const STRIPE_FIXED_FEE_USD = 0.3
/** Net-after-fees must clear this multiple of worst-case AI spend. */
export const COST_MARGIN_MULTIPLIER = 3
/** Annual checkout: charge 10× monthly (~2 months free). */
export const ANNUAL_MONTHS_BILLED = 10

export interface PlanWorstCaseInputs {
  aiTurnsPerMonth: number
  sceneImagesPerMonth: number
  portraitsPerMonth: number
}

function usdPerMillion(inputTokens: number, inputRate: number, outputTokens: number, outputRate: number): number {
  return (inputTokens / 1_000_000) * inputRate + (outputTokens / 1_000_000) * outputRate
}

export function estimatedUsdPerPg13TurnCall(): number {
  return usdPerMillion(
    ESTIMATED_INPUT_TOKENS_PER_TURN_CALL,
    XAI_INPUT_USD_PER_MILLION,
    ESTIMATED_OUTPUT_TOKENS_PER_TURN_CALL,
    XAI_OUTPUT_USD_PER_MILLION,
  )
}

export function estimatedUsdPerMatureTurnCall(): number {
  return usdPerMillion(
    ESTIMATED_INPUT_TOKENS_PER_TURN_CALL,
    VENICE_INPUT_USD_PER_MILLION,
    ESTIMATED_OUTPUT_TOKENS_PER_TURN_CALL,
    VENICE_OUTPUT_USD_PER_MILLION,
  )
}

/** Blended worst-case cost of one billed turn (mature + PG-13). */
export function estimatedUsdPerBilledTurnWorst(): number {
  const pg = estimatedUsdPerPg13TurnCall()
  const mature = estimatedUsdPerMatureTurnCall()
  const blended = pg * (1 - MATURE_TURN_FRACTION_WORST_CASE) + mature * MATURE_TURN_FRACTION_WORST_CASE
  return blended * MODEL_CALLS_PER_BILLED_TURN
}

export function estimatedUsdPerSceneImage(): number {
  const prompt = usdPerMillion(
    IMAGE_PROMPT_INPUT_TOKENS,
    XAI_INPUT_USD_PER_MILLION,
    IMAGE_PROMPT_OUTPUT_TOKENS,
    XAI_OUTPUT_USD_PER_MILLION,
  )
  return prompt + IMAGE_USD_EACH
}

export function estimatedUsdPerSummary(): number {
  return usdPerMillion(
    SUMMARY_INPUT_TOKENS,
    SUMMARY_USD_INPUT_PER_MILLION,
    SUMMARY_OUTPUT_TOKENS,
    SUMMARY_USD_OUTPUT_PER_MILLION,
  )
}

/** Max-usage AI cost for one billing month (turns + images + portraits + story summaries). */
export function worstCaseMonthlyAiUsd(plan: PlanWorstCaseInputs): number {
  const turns = plan.aiTurnsPerMonth * estimatedUsdPerBilledTurnWorst()
  const images = (plan.sceneImagesPerMonth + plan.portraitsPerMonth) * estimatedUsdPerSceneImage()
  const summaries = Math.ceil(plan.aiTurnsPerMonth / 15) * estimatedUsdPerSummary()
  return turns + images + summaries
}

export function netAfterStripeFees(priceUsd: number): number {
  return priceUsd - (priceUsd * STRIPE_PERCENT_FEE + STRIPE_FIXED_FEE_USD)
}

/** Minimum list price so net revenue clears {@link COST_MARGIN_MULTIPLIER}× worst-case AI. */
export function minimumPriceUsdForWorstCase(worstCaseUsd: number): number {
  const targetNet = COST_MARGIN_MULTIPLIER * worstCaseUsd
  return (targetNet + STRIPE_FIXED_FEE_USD) / (1 - STRIPE_PERCENT_FEE)
}

export function priceMeetsMargin(priceUsd: number, plan: PlanWorstCaseInputs): boolean {
  return netAfterStripeFees(priceUsd) >= COST_MARGIN_MULTIPLIER * worstCaseMonthlyAiUsd(plan)
}

/** @deprecated Use priceMeetsMargin with full plan limits. */
export function allowanceStaysAboveCost(priceUsd: number, turns: number): boolean {
  return priceMeetsMargin(priceUsd, {
    aiTurnsPerMonth: turns,
    sceneImagesPerMonth: 0,
    portraitsPerMonth: 0,
  })
}

export function annualListPriceUsd(monthlyUsd: number): number {
  return monthlyUsd * ANNUAL_MONTHS_BILLED
}