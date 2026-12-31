import styles from "./hud.module.css"

export type PartyRailMember = {
  id: string
  name: string
  portraitSrc?: string | null
  hp: number
  maxHp: number
  level?: number
  leader?: boolean
  present?: boolean
}

export function PartyRail({ members }: { members: PartyRailMember[] }) {
  if (members.length === 0) return null
  return (
    <aside className={styles.rail} data-testid="party-rail" aria-label="Party">
      {members.map((member) => {
        const pct = member.maxHp > 0 ? Math.max(0, Math.min(100, (member.hp / member.maxHp) * 100)) : 0
        return (
          <div
            key={member.id}
            className={`${styles.card} ${member.leader ? styles.cardLeader : styles.cardAlly}`}
          >
            <div className={styles.portraitWrap}>
              {member.portraitSrc ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={member.portraitSrc} alt="" />
              ) : null}
              {member.level != null ? <span className={styles.lvl}>{member.level}</span> : null}
            </div>
            <div>
              <p className={styles.partyName}>{member.name}</p>
              {member.present ? (
                <p className={styles.hpNum}>Present</p>
              ) : (
                <>
                  <div className={styles.hpBar} data-testid="party-hp-bar">
                    <div className={styles.hpFill} style={{ width: `${pct}%` }} />
                  </div>
                  <p className={styles.hpNum}>
                    {member.hp} / {member.maxHp} HP
                  </p>
                </>
              )}
            </div>
          </div>
        )
      })}
    </aside>
  )
}
