import { affinityWord, tensionWord, trustWord } from "@/lib/game/bonds"
import styles from "./bonds.module.css"

export type MeterChipKind = "affinity" | "trust" | "tension"

const KIND_LABEL: Record<MeterChipKind, string> = {
  affinity: "Affinity",
  trust: "Trust",
  tension: "Tension",
}

const KIND_CLASS: Record<MeterChipKind, string> = {
  affinity: styles.meterAffinity,
  trust: styles.meterTrust,
  tension: styles.meterTension,
}

export function MeterChip({
  kind,
  value,
}: {
  kind: MeterChipKind
  value: number
}) {
  const word =
    kind === "affinity"
      ? affinityWord(value)
      : kind === "trust"
        ? trustWord(value)
        : tensionWord(value)
  const filled = Math.max(0, Math.min(5, Math.round(value / 2)))
  return (
    <span className={`${styles.chip} ${KIND_CLASS[kind]}`}>
      {KIND_LABEL[kind]} · {word}
      <span className={styles.meterSegments} aria-hidden>
        {Array.from({ length: 5 }, (_, i) => (
          <span
            key={i}
            className={`${styles.meterSegment} ${i < filled ? styles.meterSegmentOn : ""}`}
          />
        ))}
      </span>
    </span>
  )
}