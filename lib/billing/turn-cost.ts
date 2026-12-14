const XAI_CACHED_INPUT_USD_PER_MILLION = 0.2
const XAI_FRESH_INPUT_USD_PER_MILLION = 1.25
const XAI_OUTPUT_USD_PER_MILLION = 2.5
const LLAMA_MEMORY_INPUT_USD_PER_MILLION = 0.05
const LLAMA_MEMORY_OUTPUT_USD_PER_MILLION = 0.08

export function pg13TurnUsd(input: {
  cachedInputTokens: number
  freshInputTokens: number
  outputTokens: number
  calls: number
  memoryInputTokens: number
  memoryOutputTokens: number
}): number {
  const narrationInput =
    (input.cachedInputTokens / 1_000_000) * XAI_CACHED_INPUT_USD_PER_MILLION +
    (input.freshInputTokens / 1_000_000) * XAI_FRESH_INPUT_USD_PER_MILLION
  const narrationOutput = (input.outputTokens / 1_000_000) * XAI_OUTPUT_USD_PER_MILLION
  const narration = (narrationInput + narrationOutput) * input.calls
  const memory =
    (input.memoryInputTokens / 1_000_000) * LLAMA_MEMORY_INPUT_USD_PER_MILLION +
    (input.memoryOutputTokens / 1_000_000) * LLAMA_MEMORY_OUTPUT_USD_PER_MILLION
  return narration + memory
}