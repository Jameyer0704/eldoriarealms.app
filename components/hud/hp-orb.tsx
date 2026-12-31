import styles from "./hud.module.css"

export function HpOrb({ hp, maxHp }: { hp: number; maxHp: number }) {
  return (
    <div className={styles.orbHousing} data-testid="hp-orb" aria-label={`${hp} of ${maxHp} hit points`}>
      <div className={styles.orbInner}>
        <div className={styles.orbVal}>{hp}</div>
        <div className={styles.orbLbl}>
          {hp} / {maxHp} HP
        </div>
      </div>
    </div>
  )
}
