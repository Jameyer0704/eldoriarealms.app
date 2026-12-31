import styles from "./hud.module.css"

export function GoldPill({ label }: { label: string }) {
  return (
    <div className={styles.goldPill} data-testid="gold-pill">
      <span className={styles.coin} aria-hidden />
      {label}
    </div>
  )
}

export function CombatModeButton({
  combat,
  onToggle,
}: {
  combat: boolean
  onToggle: () => void
}) {
  return (
    <button type="button" className={styles.combatBtn} onClick={onToggle}>
      {combat ? "✦ Dialogue" : "⚔ Combat"}
    </button>
  )
}
