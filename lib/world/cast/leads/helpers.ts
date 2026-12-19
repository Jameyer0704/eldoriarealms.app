import type { CastLeadProfile, RomanceArcStep } from "@/lib/world/cast/types"

export function arc(
  title: string,
  steps: [string, string, string, string, string],
  steamy: string,
  explicitStage: "confidant" | "beloved",
  explicit: string,
): CastLeadProfile["romanceArc"] {
  const mapped: RomanceArcStep[] = steps.map((summary, i) => ({
    step: (i + 1) as RomanceArcStep["step"],
    summary,
  }))
  return {
    title,
    steps: mapped,
    matureBeats: { steamy, explicitStage, explicit },
  }
}

export function milestones(): CastLeadProfile["milestoneStages"] {
  return ["acquaintance", "spark", "confidant", "beloved"]
}