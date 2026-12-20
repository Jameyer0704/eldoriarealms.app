import { TimeOfDayIcon } from "@/components/world/icons/time-of-day-icon"
import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/room-chrome.module.css"
import { timeLabel, type TimeOfDay } from "@/lib/game/world-clock"
import { normalizeTimeOfDay } from "@/lib/art/eldoria-plates"
import { cn } from "@/lib/utils"

export type RoomHeaderProps = {
  locationName: string
  timeOfDay?: TimeOfDay | string
  className?: string
}

export function RoomHeader({ locationName, timeOfDay = "dusk", className }: RoomHeaderProps) {
  const bucket = normalizeTimeOfDay(timeOfDay)
  const label = timeLabel(bucket)
  const title = `${locationName} · ${label}`
  return (
    <header className={cn(tokens.shell, styles.headerPill, className)} aria-label={title}>
      <TimeOfDayIcon bucket={bucket} className={styles.timeIcon} />
      <span className={styles.headerText}>
        <span className={styles.headerLocation}>{locationName}</span>
        <span aria-hidden> · </span>
        <span className={styles.headerTime}>{label}</span>
      </span>
    </header>
  )
}