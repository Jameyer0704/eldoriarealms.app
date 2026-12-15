"use client"

import { lookupNpc } from "@/lib/content/npcs"
import { npcDefinitionById } from "@/lib/world/npc-cast"
import { bondWordForAffection, type StoryMemory } from "@/lib/game/story-memory"
import styles from "@/components/hud/reader-ledger.module.css"

export function LibraryCodex({ memory }: { memory: StoryMemory | null }) {
  const contacts = new Map<string, { name: string; voice: string; affection: number }>()
  for (const npc of memory?.npcs ?? []) {
    if (contacts.has(npc.id)) continue
    const catalog = lookupNpc(npc.id)
    if (!catalog && !npcDefinitionById(npc.id)) continue
    contacts.set(npc.id, {
      name: catalog?.name ?? npc.name,
      voice: catalog?.voice ?? npc.voice,
      affection: npc.affection,
    })
  }

  return (
    <section className={styles.ledger}>
      <div className={styles.heading}>
        <h3>Codex</h3>
        <span className={styles.gold}>
          {contacts.size} {contacts.size === 1 ? "contact" : "contacts"}
        </span>
      </div>
      {!contacts.size && (
        <p className={styles.intro}>
          As you meet people, their voices and your bonds will appear here.
        </p>
      )}
      {[...contacts].map(([id, { name, voice, affection }]) => {
        const word = bondWordForAffection(affection)
        return (
          <article key={id} className={styles.entry}>
            <div className={styles.heading + " min-h-11"}>
              <h4>{name}</h4>
              <span className={styles.gold} aria-live="polite" aria-atomic="true">
                <span className="sr-only">Bond with {name} </span>
                <span key={word} className="bond-swap">
                  {word}
                </span>
              </span>
            </div>
            <p>{voice}</p>
          </article>
        )
      })}
    </section>
  )
}
