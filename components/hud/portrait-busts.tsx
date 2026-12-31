import styles from "./hud.module.css"

export type PortraitBustPerson = {
  name: string
  portraitSrc?: string | null
}

function Bust({
  person,
  player = false,
}: {
  person: PortraitBustPerson
  player?: boolean
}) {
  const initial = person.name.trim().charAt(0).toUpperCase() || "?"
  return (
    <div className={`${styles.bustFrame} ${player ? styles.playerBust : ""}`}>
      <div className={styles.bustInner}>
        {person.portraitSrc ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={person.portraitSrc} alt={person.name} />
        ) : (
          <span className={styles.bustFallback} aria-hidden>
            {initial}
          </span>
        )}
      </div>
      <div className={styles.nameplate}>{person.name}</div>
    </div>
  )
}

export function PortraitBusts({
  speaker,
  player,
}: {
  speaker?: PortraitBustPerson | null
  player?: PortraitBustPerson | null
}) {
  if (!speaker && !player) return null
  return (
    <div className={styles.bustRow} data-testid="portrait-busts">
      {speaker ? <Bust person={speaker} /> : <span />}
      {player ? <Bust person={player} player /> : null}
    </div>
  )
}
