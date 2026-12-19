import { stageLabel } from "@/lib/game/bonds"
import type { RomanceStage } from "@/lib/game/bonds"
import styles from "./bonds.module.css"

export function StageChip({
  stage,
  romanceDeclined,
}: {
  stage: RomanceStage
  romanceDeclined?: boolean
}) {
  const label = stageLabel(stage, romanceDeclined)
  const sparkPlus =
    !romanceDeclined &&
    (stage === "spark" || stage === "confidant" || stage === "beloved")
  return (
    <span
      className={`${styles.chip} ${styles.stageChip} ${sparkPlus ? styles.stageSpark : ""}`}
    >
      {label}
    </span>
  )
}