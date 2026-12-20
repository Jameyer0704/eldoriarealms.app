"use client"

import { useId, useMemo, useState } from "react"
import { navigateButtons, ReplyControls } from "@/components/game/command-form"
import type { MagicSchool } from "@/lib/game/magic"
import {
  GRIMOIRE_COPY,
  SCHOOL_DEFS,
  SPELL_CATALOG,
  DUET_SPELLS,
  MAGIC_SCHOOLS,
} from "@/lib/game/magic"
import type { RomanceStage } from "@/lib/game/bonds"
import { SpellCard } from "./spell-card"
import styles from "./grimoire.module.css"

export type GrimoireTab = "spells" | "duet" | "schools"

const DUET_NPC_NAMES: Record<string, string> = {
  ysra_venn: "Ysra Venn",
  orren_vale: "Orren Vale",
  miri: "Miri",
  lord_cael_maren: "Lord Cael Maren",
}

export interface GrimoirePanelProps {
  knownSpellIds?: string[]
  spellSlots?: number
  threadPoints?: number
  overchargeAvailable?: boolean
  presentNpcIds?: string[]
  bondStages?: Record<string, RomanceStage | undefined>
  onCast?: (spellId: string) => void
}

export function GrimoirePanel({
  knownSpellIds = [],
  spellSlots = 0,
  threadPoints = 0,
  overchargeAvailable = false,
  presentNpcIds = [],
  bondStages = {},
  onCast,
}: GrimoirePanelProps) {
  const [tab, setTab] = useState<GrimoireTab>("spells")
  const group = useId()

  const knownSet = useMemo(() => new Set(knownSpellIds), [knownSpellIds])

  const knownSpells = useMemo(() => SPELL_CATALOG.filter((s) => knownSet.has(s.id)), [knownSet])

  const duetList = useMemo(() => {
    return DUET_SPELLS.map((spell) => {
      const npcId = spell.cost.duetNpcId ?? ""
      return {
        spell,
        npcName: DUET_NPC_NAMES[npcId] ?? npcId,
        bondStage: bondStages[npcId] ?? ("stranger" as RomanceStage),
        npcPresent: presentNpcIds.includes(npcId),
      }
    })
  }, [bondStages, presentNpcIds])

  return (
    <div className={styles.root} data-testid="grimoire-panel">
      <h2 className={styles.title}>{GRIMOIRE_COPY.panelTitle}</h2>

      <ReplyControls label="Grimoire command">
        <div
          className={styles.tabs}
          role="tablist"
          aria-label="Grimoire sections"
          onKeyDown={(event) => navigateButtons(event)}
        >
          {(
            [
              ["spells", GRIMOIRE_COPY.tabSpells],
              ["duet", GRIMOIRE_COPY.tabDuet],
              ["schools", GRIMOIRE_COPY.tabSchools],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              role="tab"
              id={group + id}
              data-reply=""
              tabIndex={tab === id ? 0 : -1}
              aria-controls={group}
              aria-selected={tab === id}
              className={`${styles.tab} ${tab === id ? styles.tabActive : ""}`}
              onFocus={() => setTab(id)}
              onClick={() => setTab(id)}
            >
              {label}
            </button>
          ))}
        </div>

        <div className={styles.meters}>
          <span>
            {GRIMOIRE_COPY.slotMeter} <span className={styles.meterValue}>{spellSlots}</span>
          </span>
          <span>
            {GRIMOIRE_COPY.threadMeter} <span className={styles.meterValue}>{threadPoints}</span>
          </span>
        </div>

        <div className={styles.list} role="tabpanel" id={group} aria-labelledby={group + tab}>
          {tab === "spells" &&
            (knownSpells.length === 0 ? (
              <p className={styles.empty}>{GRIMOIRE_COPY.empty}</p>
            ) : (
              knownSpells.map((spell) => (
                <SpellCard
                  key={spell.id}
                  spell={spell}
                  spellSlots={spellSlots}
                  overchargeAvailable={overchargeAvailable}
                  onCast={onCast}
                />
              ))
            ))}

          {tab === "duet" &&
            duetList.map(({ spell, npcName, bondStage, npcPresent }) => (
              <SpellCard
                key={spell.id}
                spell={spell}
                known
                spellSlots={spellSlots}
                duetNpcName={npcName}
                bondStage={bondStage}
                npcPresent={npcPresent}
                onCast={onCast}
              />
            ))}

          {tab === "schools" &&
            MAGIC_SCHOOLS.map((id: MagicSchool) => {
              const def = SCHOOL_DEFS[id]
              return (
                <section key={id} className={styles.schoolBlock}>
                  <h3 className={styles.schoolName}>{def.name}</h3>
                  <p className={styles.schoolVibe}>{def.vibe}</p>
                </section>
              )
            })}
        </div>
      </ReplyControls>
    </div>
  )
}
