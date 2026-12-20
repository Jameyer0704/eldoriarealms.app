"use client"

import { useMemo, useState } from "react"
import type { StoryMemory, AffectionDelta } from "@/lib/game/story-memory"
import type { RomanceStage } from "@/lib/game/bonds"
import { pickMemoryForPrompt } from "@/lib/game/bonds/memory-entries"
import { BondCard, type BondCardSubject } from "./bond-card"
import { BondsEmpty } from "./bonds-empty"
import { NpcDetailSheet, type NpcDetailData } from "./npc-detail-sheet"
import styles from "./bonds.module.css"

function hasBondMeasure(row: {
  affection: number
  stage?: RomanceStage
  metTurns?: number
  recruited?: boolean
}): boolean {
  if (row.recruited) return true
  if ((row.metTurns ?? 0) > 0) return true
  if (row.affection !== 0) return true
  if (row.stage && row.stage !== "stranger") return true
  return false
}

function toSubject(
  row: {
    id: string
    name: string
    role: string
    affection: number
    trust?: number
    tension?: number
    stage?: RomanceStage
    romanceDeclined?: boolean
    recruited?: boolean
    metTurns?: number
    memory?: { text: string }[]
    giftsReceived?: string[]
  },
): BondCardSubject | null {
  if (!hasBondMeasure(row)) return null
  return {
    id: row.id,
    name: row.name,
    role: row.role,
    affection: row.affection,
    trust: row.trust ?? 0,
    tension: row.tension ?? 0,
    stage: row.stage ?? "stranger",
    romanceDeclined: row.romanceDeclined,
  }
}

export function BondsPanel({
  memory,
  deltas: _deltas,
}: {
  memory: StoryMemory | null
  deltas?: AffectionDelta[]
}) {
  const [openId, setOpenId] = useState<string | null>(null)

  const subjects = useMemo(() => {
    if (!memory) return []
    const list: BondCardSubject[] = []
    for (const c of memory.companions) {
      const s = toSubject(c)
      if (s) list.push(s)
    }
    for (const n of memory.npcs) {
      if (!n.romanceable && n.affection < 2) continue
      const s = toSubject(n)
      if (s) list.push(s)
    }
    return list.sort((a, b) => a.name.localeCompare(b.name))
  }, [memory])

  const detail: NpcDetailData | null = useMemo(() => {
    if (!memory || !openId) return null
    const row =
      memory.npcs.find((n) => n.id === openId) ??
      memory.companions.find((c) => c.id === openId)
    if (!row) return null
    const remembered = pickMemoryForPrompt(row.memory ?? [], 5).map((m) => m.text)
    return {
      id: row.id,
      name: row.name,
      role: row.role,
      affection: row.affection,
      trust: row.trust ?? 0,
      tension: row.tension ?? 0,
      stage: row.stage ?? "stranger",
      romanceDeclined: row.romanceDeclined,
      remembered,
      giftsReceived: row.giftsReceived ?? [],
    }
  }, [memory, openId])

  return (
    <div className={styles.root}>
      <h2 className={styles.title} title="Bonds show how companions feel about you.">
        Bonds
      </h2>
      <p className={styles.hint}>Bonds show how companions feel about you.</p>
      <div className={styles.cardList}>
        {subjects.length === 0 ? (
          <BondsEmpty />
        ) : (
          subjects.map((s) => <BondCard key={s.id} subject={s} onOpen={setOpenId} />)
        )}
      </div>
      <NpcDetailSheet data={detail} onClose={() => setOpenId(null)} />
    </div>
  )
}