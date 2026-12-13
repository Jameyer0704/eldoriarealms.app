import {
  DEFAULT_IMAGE_FALLBACK_MODEL,
  DEFAULT_MATURE_FALLBACK_MODEL,
  DEFAULT_MATURE_MODEL,
  DEFAULT_PG13_FALLBACK_MODEL,
  DEFAULT_SUMMARY_FALLBACK_MODEL,
  DEFAULT_TEXT_MODEL,
  getImageModelId,
} from "@/lib/ai/provider"
import {
  IMAGE_USD_EACH,
  USD_MICROCENTS,
  XAI_INPUT_USD_PER_MILLION,
  XAI_OUTPUT_USD_PER_MILLION,
} from "@/lib/billing/cost"

export { USD_MICROCENTS }
export const MICROCENTS_PER_CENT = 1_000_000

export type AiProvider = "xai" | "openrouter" | "none" | "unknown"
export type AiCallType = "dm_turn" | "memory_update" | "portrait" | "scene_art" | "tts" | "other"
export type AiCallStatus = "ok" | "error" | "blocked"

export interface AiCallCostInput {
  model: string
  callType: AiCallType
  inputTokens?: number
  outputTokens?: number
  units?: number
}

interface RateRow {
  inputMicrocentsPerM: number
  outputMicrocentsPerM: number
  unitMicrocents: number
}

const GROK420: RateRow = {
  inputMicrocentsPerM: Math.round(XAI_INPUT_USD_PER_MILLION * USD_MICROCENTS),
  outputMicrocentsPerM: Math.round(XAI_OUTPUT_USD_PER_MILLION * USD_MICROCENTS),
  unitMicrocents: 0,
}

const VENICE: RateRow = {
  inputMicrocentsPerM: 20_000_000,
  outputMicrocentsPerM: 90_000_000,
  unitMicrocents: 0,
}

const DEEPSEEK: RateRow = {
  inputMicrocentsPerM: 9_000_000,
  outputMicrocentsPerM: 18_000_000,
  unitMicrocents: 0,
}

const NEMO: RateRow = {
  inputMicrocentsPerM: 2_900_000,
  outputMicrocentsPerM: 3_000_000,
  unitMicrocents: 0,
}

const LLAMA: RateRow = {
  inputMicrocentsPerM: 5_000_000,
  outputMicrocentsPerM: 8_000_000,
  unitMicrocents: 0,
}

const IMAGE_UNIT = Math.round(IMAGE_USD_EACH * USD_MICROCENTS)

const EXACT: Record<string, RateRow> = {
  [DEFAULT_TEXT_MODEL]: GROK420,
  "grok-3-mini": GROK420,
  [DEFAULT_PG13_FALLBACK_MODEL]: DEEPSEEK,
  [DEFAULT_MATURE_MODEL]: VENICE,
  [DEFAULT_MATURE_FALLBACK_MODEL]: NEMO,
  [DEFAULT_SUMMARY_FALLBACK_MODEL]: LLAMA,
  [DEFAULT_IMAGE_FALLBACK_MODEL]: { inputMicrocentsPerM: 0, outputMicrocentsPerM: 0, unitMicrocents: IMAGE_UNIT },
  [getImageModelId()]: { inputMicrocentsPerM: 0, outputMicrocentsPerM: 0, unitMicrocents: IMAGE_UNIT },
}

function tokensToMicrocents(tokens: number, microcentsPerMillion: number): number {
  if (!Number.isFinite(tokens) || tokens <= 0 || microcentsPerMillion <= 0) return 0
  return Math.round((tokens * microcentsPerMillion) / 1_000_000)
}

function resolveRates(model: string, callType: AiCallType): RateRow {
  if (EXACT[model]) return EXACT[model]
  if (model.startsWith("grok-4")) return GROK420
  if (model === "grok-3-mini" || model.includes("grok-3-mini")) return GROK420
  if (model.startsWith("deepseek/")) return DEEPSEEK
  if (model.includes("cognitivecomputations/dolphin")) return VENICE
  if (model.startsWith("mistralai/mistral-nemo")) return NEMO
  if (model.startsWith("meta-llama/llama-3.1-8b")) return LLAMA
  if (model.startsWith("google/gemini-2.5-flash-image")) {
    return { inputMicrocentsPerM: 0, outputMicrocentsPerM: 0, unitMicrocents: IMAGE_UNIT }
  }
  if (callType === "portrait" || callType === "scene_art") {
    return { inputMicrocentsPerM: 0, outputMicrocentsPerM: 0, unitMicrocents: IMAGE_UNIT }
  }
  return GROK420
}

export function estimateAiCallCostMicrocents(input: AiCallCostInput): number {
  if (input.callType === "tts") return 0
  const model = typeof input.model === "string" ? input.model : ""
  const rates = resolveRates(model, input.callType)
  const rawUnits = input.units ?? 0
  const units = Number.isFinite(rawUnits) && rawUnits > 0 ? rawUnits : 0
  const unitCost = Math.round(rates.unitMicrocents * units)
  const tokenCost =
    tokensToMicrocents(input.inputTokens ?? 0, rates.inputMicrocentsPerM) +
    tokensToMicrocents(input.outputTokens ?? 0, rates.outputMicrocentsPerM)
  const total = unitCost + tokenCost
  if (!Number.isFinite(total) || total < 0) return 0
  return Math.round(total)
}

export function microcentsToCents(microcents: number): number {
  if (!Number.isFinite(microcents) || microcents < 0) return 0
  return Math.round(microcents / MICROCENTS_PER_CENT)
}

/** Exposed for tests that lock rates to planning constants. */
export function grok420InputMicrocentsPerM(): number {
  return GROK420.inputMicrocentsPerM
}

export function grok420OutputMicrocentsPerM(): number {
  return GROK420.outputMicrocentsPerM
}

export function veniceInputMicrocentsPerM(): number {
  return VENICE.inputMicrocentsPerM
}

export function veniceOutputMicrocentsPerM(): number {
  return VENICE.outputMicrocentsPerM
}

export function geminiImageUnitMicrocents(): number {
  return IMAGE_UNIT
}