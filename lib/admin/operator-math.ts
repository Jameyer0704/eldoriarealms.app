import { formatUsdFromCents } from "@/lib/affiliates/format"

export interface OperatorSpendInput {
  unavailable: boolean
  globalCents: number
  globalCapCents: number
  freeCents: number
  freeCapCents: number
  globalTripped: boolean
  freeTripped: boolean
}

export function formatOperatorSpend(view: OperatorSpendInput): {
  unavailable: boolean
  globalLine: string
  freeLine: string
  status: string | null
} {
  if (view.unavailable) {
    return { unavailable: true, globalLine: "", freeLine: "", status: null }
  }
  const status = view.globalTripped
    ? "Global cap is on. New AI calls are paused."
    : view.freeTripped
      ? "Free-tier cap is on. Subscribers still play."
      : null
  return {
    unavailable: false,
    globalLine: `All players: ${formatUsdFromCents(view.globalCents)} of ${formatUsdFromCents(view.globalCapCents)}`,
    freeLine: `Free and guest pool: ${formatUsdFromCents(view.freeCents)} of ${formatUsdFromCents(view.freeCapCents)}`,
    status,
  }
}