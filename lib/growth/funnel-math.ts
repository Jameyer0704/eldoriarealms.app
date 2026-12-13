export const FUNNEL_WINDOW_DAYS = 30

export type ServerFunnelStageId = "signup" | "first_turn" | "fifth_turn" | "paid"

export interface FunnelStage {
  id: ServerFunnelStageId
  label: string
  count: number
}

export interface FunnelUserFacts {
  anonymous: boolean
  createdAt: Date
  turnCount: number
  paid: boolean
}

export function foldServerFunnel(users: FunnelUserFacts[], windowStart: Date): FunnelStage[] {
  const cohort = users.filter((u) => !u.anonymous && u.createdAt >= windowStart)
  const signup = cohort.length
  const firstTurn = cohort.filter((u) => u.turnCount >= 1).length
  const fifthTurn = cohort.filter((u) => u.turnCount >= 5).length
  const paid = cohort.filter((u) => u.paid).length

  return [
    { id: "signup", label: "Signed up", count: signup },
    { id: "first_turn", label: "Played a turn", count: firstTurn },
    { id: "fifth_turn", label: "Played five turns", count: fifthTurn },
    { id: "paid", label: "Paid", count: paid },
  ]
}

export function funnelRate(count: number, signup: number): string {
  if (!Number.isFinite(signup) || signup <= 0) return "—"
  return `${Math.round((count / signup) * 100)}%`
}