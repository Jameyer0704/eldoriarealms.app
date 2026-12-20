import tokens from "@/components/world/world-tokens.module.css"
import styles from "@/components/world/room-chrome.module.css"
import { cn } from "@/lib/utils"

export type RoomPresenceProps = {
  names: string[]
  className?: string
}

export function RoomPresence({ names, className }: RoomPresenceProps) {
  const visible = names.slice(0, 4)
  const overflow = Math.max(0, names.length - 4)
  if (names.length === 0) {
    return (
      <p className={cn(tokens.shell, styles.presenceEmpty, className)}>No one you know is here.</p>
    )
  }
  return (
    <div className={cn(tokens.shell, styles.presenceRow, className)}>
      <span className={styles.presenceLabel}>Here now:</span>
      <ul className={styles.avatarStack} aria-label={`Here now: ${names.join(", ")}`}>
        {visible.map((name) => (
          <li key={name} className={styles.avatar} title={name}>
            <span className={styles.avatarInitial}>{name.trim().slice(0, 1).toUpperCase()}</span>
            <span className="sr-only">{name}</span>
          </li>
        ))}
        {overflow > 0 ? (
          <li className={styles.avatar} aria-label={`${overflow} more`}>
            +{overflow}
          </li>
        ) : null}
      </ul>
      <span className={styles.presenceNames}>{visible.join(", ")}</span>
    </div>
  )
}