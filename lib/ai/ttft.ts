import { logger } from "@/lib/logger"

export interface TtftRecord {
  sessionId: string
  phase: "opening" | "turn" | "roll"
  provider: string
  model: string
  ttftMs: number
  totalMs?: number
}

export function logDmTtft(record: TtftRecord): void {
  logger.info("dm_ttft", record as unknown as Record<string, unknown>)
}