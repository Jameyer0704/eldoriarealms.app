import type { RomanceStage } from "./types"

export function affinityWord(n: number): "Cold" | "Distant" | "Warm" | "Drawn" | "Devoted" {
  if (n >= 8) return "Devoted"
  if (n >= 5) return "Drawn"
  if (n >= 2) return "Warm"
  if (n >= 0) return "Distant"
  return "Cold"
}

export function trustWord(n: number): "Wary" | "Guarded" | "Trusting" | "Confides in you" {
  if (n >= 8) return "Confides in you"
  if (n >= 5) return "Trusting"
  if (n >= 2) return "Guarded"
  return "Wary"
}

export function tensionWord(n: number): "Calm" | "Charged" | "Strained" | "Frayed" {
  if (n >= 4) return "Frayed"
  if (n >= 3) return "Strained"
  if (n >= 1) return "Charged"
  return "Calm"
}

export function stageLabel(stage: RomanceStage, romanceDeclined?: boolean): string {
  if (romanceDeclined) return "Close friend"
  switch (stage) {
    case "stranger":
      return "Stranger"
    case "acquaintance":
      return "Acquaintance"
    case "friend":
      return "Friend"
    case "spark":
      return "Spark"
    case "confidant":
      return "Confidant"
    case "beloved":
      return "Beloved"
    default:
      return "Stranger"
  }
}

export type MeterKind = "Affinity" | "Trust" | "Tension"

export function meterLabel(kind: MeterKind): string {
  return kind
}