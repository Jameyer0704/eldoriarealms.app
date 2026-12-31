"use client"

import { useMemo, useState } from "react"
import { CombatPanel } from "@/components/combat/combat-panel"
import { StoryComposer } from "@/components/composer/story-composer"
import { CombatModeButton, GoldPill } from "@/components/hud/brass-pills"
import { Filigree } from "@/components/hud/filigree"
import { LocationPlaque } from "@/components/hud/location-plaque"
import { PartyRail } from "@/components/hud/party-rail"
import { PortraitBusts } from "@/components/hud/portrait-busts"
import { ChoiceCards } from "@/components/story/choice-cards"
import { useTypewriter } from "@/components/story/use-typewriter"
import type { CombatEncounter } from "@/lib/game/combat/types"
import styles from "./look-a-demo.module.css"

const LINE =
  "“Twelve names vanished from the ferry register before sundown, Aria. If Vane's enforcers catch us holding the inked copy, neither of us makes the morning tide—so tell me quickly: who do you trust?”"

const PARTY = [
  {
    id: "aria",
    name: "Aria · Rogue",
    portraitSrc: "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
    hp: 24,
    maxHp: 24,
    level: 3,
    leader: true,
  },
  {
    id: "ysra",
    name: "Ysra Venn",
    portraitSrc: "/images/eldoria/portraits/portrait-ysra-venn-neutral.webp",
    hp: 22,
    maxHp: 24,
    level: 3,
  },
]

const ENCOUNTER: CombatEncounter = {
  id: "look-a",
  registered: true,
  ownerPlayerId: "aria",
  revision: 1,
  seed: "look-a",
  status: "active",
  round: 1,
  turnIndex: 0,
  order: ["aria", "thug", "ysra"],
  fighters: [
    {
      id: "aria",
      name: "Aria",
      team: "player",
      hp: 24,
      maxHp: 24,
      ac: 14,
      initiative: 18,
      dexMod: 3,
      attackBonus: 5,
      damageExpr: "1d6+3",
    },
    {
      id: "thug",
      name: "Dock Thug",
      team: "enemy",
      enemyId: "dock-thug",
      hp: 18,
      maxHp: 22,
      ac: 13,
      initiative: 14,
      dexMod: 1,
      attackBonus: 3,
      damageExpr: "1d6+1",
      intent: { kind: "attack", label: "hefts an iron belaying pin" },
    },
    {
      id: "ysra",
      name: "Ysra",
      team: "player",
      hp: 22,
      maxHp: 24,
      ac: 13,
      initiative: 11,
      dexMod: 2,
      attackBonus: 4,
      damageExpr: "1d8+2",
    },
  ],
  playerDefending: false,
  lastRoll: null,
  lastFeedback: null,
  loot: [],
  gold: 0,
  xp: 0,
}

export function LookADemo({ combat: combatProp, instant }: { combat: boolean; instant: boolean }) {
  const [combat, setCombat] = useState(combatProp)
  const typed = useTypewriter(LINE, !instant)
  const encounter = useMemo(() => ENCOUNTER, [])

  return (
    <div className={styles.viewport} data-mode={combat ? "combat" : "dialogue"} data-testid="look-a-demo">
      <div className={styles.scene} aria-hidden />
      <div className={styles.vignette} aria-hidden />
      {combat ? (
        <div className={styles.isoWrap} aria-hidden>
          <div className={styles.isoGrid}>
            <div className={styles.isoArc} />
            <div className={`${styles.isoToken} ${styles.isoPlayer}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp" alt="" />
            </div>
            <div className={`${styles.isoToken} ${styles.isoAlly}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/images/eldoria/portraits/portrait-ysra-venn-neutral.webp" alt="" />
            </div>
            <div className={`${styles.isoToken} ${styles.isoEnemy}`}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/assets/cartoon/bosses/boss-vane-keyart.webp" alt="" />
            </div>
          </div>
        </div>
      ) : null}

      <header className={styles.topHud}>
        <LocationPlaque place="Harbor Docks" subtitle="Dusk · Low Tide · Chapter I" />
        {combat ? (
          <div className={styles.initiative} aria-label="Turn Order">
            <div className={styles.turnRibbon}>
              <div className={`${styles.initCard} ${styles.initActive}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp" alt="Aria" />
                <div className={styles.initBadge}>18 · YOU</div>
              </div>
              <div className={`${styles.initCard} ${styles.initEnemy}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/assets/cartoon/bosses/boss-vane-keyart.webp" alt="Dock Thug" />
                <div className={styles.initBadge}>14 · THUG</div>
              </div>
              <div className={styles.initCard}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src="/images/eldoria/portraits/portrait-ysra-venn-neutral.webp" alt="Ysra" />
                <div className={styles.initBadge}>11 · YSRA</div>
              </div>
            </div>
            <div className={styles.enemyPlate}>
              <span className={styles.enemyName}>Dock Thug · Lv.2</span>
              <div className={styles.enemyTrack}>
                <div className={styles.enemyFill} />
              </div>
              <span className={styles.enemyHp}>18 / 22 HP · AC 13</span>
            </div>
          </div>
        ) : null}
        <div className={styles.topRight}>
          <GoldPill label="75 GP" />
          <CombatModeButton combat={combat} onToggle={() => setCombat((value) => !value)} />
        </div>
      </header>

      <div className={styles.party}>
        <PartyRail members={PARTY} />
      </div>

      {combat ? (
        <>
          <aside className={styles.combatLog}>
            <div className={styles.combatLogTitle}>Round 1 · Pier Ambush</div>
            <div className={styles.combatLogLine}>
              <em>Aria</em> won Initiative (18) and slipped behind the salt barrels.
            </div>
            <div className={styles.combatLogLine}>
              <strong>Dock Thug</strong> hefts an iron belaying pin, blocking the gangplank.
            </div>
          </aside>
        <section className={styles.combatDock}>
          <CombatPanel
            encounter={encounter}
            player={{
              name: "Aria",
              hp: 24,
              maxHp: 24,
              ac: 14,
              spellSlots: { "1": 2 },
              spellSlotsMax: { "1": 2 },
            }}
            inventory={[
              {
                id: "tonic",
                name: "Tide Tonic",
                itemType: "potion",
                equipped: false,
                quantity: 1,
                healExpr: "2d4+2",
              },
            ]}
            spells={[{ id: "shadowstep", name: "Shadowstep", level: 0, attack: false }]}
            onAction={() => undefined}
          >
            <StoryComposer
              onSend={() => undefined}
              placeholder="Declare a tactical maneuver or improvise with the harbor terrain..."
              sendLabel="Roll"
            />
          </CombatPanel>
        </section>
        </>
      ) : (
        <main className={styles.dialogueStage}>
          <PortraitBusts
            speaker={{
              name: "Nerissa Solis",
              portraitSrc: "/assets/cartoon/portraits/portrait-nerissa-solis-warm.webp",
            }}
            player={{
              name: "Aria · You",
              portraitSrc: "/images/eldoria/portraits/portrait-lyra-moonwhisper-neutral.webp",
            }}
          />
          <section className={styles.dialoguePlate}>
            <Filigree />
            <div className={styles.speakerHeader}>
              <div className={styles.speakerTitle}>Nerissa Solis</div>
              <div className={styles.speakerRole}>Harbor Cartographer · Lantern Pier</div>
            </div>
            <p className={styles.dialogueText}>
              {typed}
              <span className={styles.caret} aria-hidden />
            </p>
            <ChoiceCards
              choices={[
                {
                  path: "adventure",
                  text: "“Show me the ferry ledger before the tide rises—I'll keep your name out of it.”",
                  tag: "Persuasion · DC 12",
                },
                {
                  path: "tactical",
                  text: "Step closer into the lantern light and study the wax seal tucked inside her coat.",
                  tag: "Insight",
                },
                {
                  path: "romantic",
                  text: "“Bailiff Vane's men are watching the pier. Come to the Lantern & Lark with me.”",
                  tag: "Bond +",
                },
              ]}
              onSelect={() => undefined}
            />
            <StoryComposer onSend={() => undefined} />
          </section>
        </main>
      )}
    </div>
  )
}
