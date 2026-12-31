"use client"

import { useMemo, useState } from "react"
import { CombatPanel } from "@/components/combat/combat-panel"
import { SceneStage } from "@/components/stage/scene-stage"
import { armorClassFromGear } from "@/lib/game/combat/armor"
import { applyAuthoritativeCombat } from "@/lib/game/combat/authority"
import { cryptoRng } from "@/lib/game/combat/rng"
import { sceneStageCombatFromEncounter } from "@/lib/game/combat/stage"
import type {
  CombatGearItem,
  CombatPlayerSnapshot,
  CombatSpellOption,
} from "@/lib/game/combat/types"
import styles from "./combat-demo.module.css"

const SPELLS: CombatSpellOption[] = [
  { id: "fire_bolt", name: "Fire Bolt", level: 0, damage: "1d10", attack: true },
  { id: "magic_missile", name: "Magic Missile", level: 1, damage: "3d4+3", attack: false },
  { id: "cure_wounds", name: "Cure Wounds", level: 1, healing: "1d8", attack: false },
]

const START_PLAYER: CombatPlayerSnapshot = {
  id: "demo-hero",
  name: "Mira",
  characterClass: "wizard",
  level: 1,
  hp: 10,
  maxHp: 10,
  storedAc: 12,
  strength: 8,
  dexterity: 14,
  constitution: 12,
  intelligence: 16,
  wisdom: 10,
  charisma: 10,
  spellSlots: { "1": 2 },
  spellSlotsMax: { "1": 2 },
  gold: 4,
  xp: 0,
}

const START_BAG: CombatGearItem[] = [
  { id: "dagger", name: "Dagger", itemType: "weapon", equipped: true, quantity: 1 },
  {
    id: "mail",
    name: "Chain Mail",
    itemType: "armor",
    equipped: false,
    quantity: 1,
    armorBonus: 16,
    armorCategory: "heavy",
  },
  {
    id: "potion",
    name: "Potion of Healing",
    itemType: "potion",
    equipped: false,
    quantity: 1,
    healExpr: "2d4+2",
  },
]

const ENEMY = {
  id: "dock-thug",
  name: "Dock thug",
  enemyId: "dock-thug",
  ac: 12,
  maxHp: 10,
  dexMod: 1,
  attackBonus: 3,
  damageExpr: "1d6+1",
}

export function CombatDemo() {
  const [player, setPlayer] = useState(START_PLAYER)
  const [inventory, setInventory] = useState(START_BAG)
  const [memory, setMemory] = useState<Record<string, unknown>>({})
  const [banner, setBanner] = useState(false)
  const [notice, setNotice] = useState("Equip chain mail to refresh AC, then start the fight.")

  const encounter = memory.combat as ReturnType<typeof applyAuthoritativeCombat>["encounter"] | undefined
  const stageCombat = sceneStageCombatFromEncounter(encounter && encounter.status === "active" ? encounter : encounter ?? null)
  const mailEquipped = inventory.find((item) => item.id === "mail")?.equipped ?? false

  const pack = useMemo(
    () => inventory.filter((item) => (item.quantity ?? 1) > 0),
    [inventory],
  )

  function startFight() {
    const result = applyAuthoritativeCombat({
      memory: {},
      player,
      inventory,
      spells: SPELLS,
      command: {
        type: "start",
        enemy: ENEMY,
        ownerPlayerId: player.id,
        seed: `demo-${Date.now()}`,
      },
      rng: cryptoRng(),
    })
    setMemory(result.memory)
    setPlayer(result.player)
    setInventory(result.inventory)
    setNotice(result.refused ?? result.encounter.lastFeedback?.text ?? "Combat started.")
  }

  function toggleMail() {
    const next = inventory.map((item) =>
      item.id === "mail" ? { ...item, equipped: !item.equipped } : item,
    )
    const nextPlayer = { ...player, storedAc: armorClassFromGear(player, next) }
    setInventory(next)
    setPlayer(nextPlayer)
    if (encounter?.status === "active") {
      const result = applyAuthoritativeCombat({
        memory,
        player: nextPlayer,
        inventory: next,
        spells: SPELLS,
        command: { type: "sync-gear" },
      })
      setMemory(result.memory)
      setPlayer(result.player)
      setNotice(`AC is now ${result.player.storedAc}.`)
      return
    }
    setNotice(next.find((item) => item.id === "mail")?.equipped ? "Chain mail equipped. AC will refresh when combat starts." : "Chain mail stowed.")
  }

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p className={styles.kicker}>WS-7 combat strip</p>
        <h1>Tactile combat demo</h1>
        <p>
          Authoritative local resolver for the Scene Stage slot. Production builds hide this route.
        </p>
      </header>

      <div className={styles.tools}>
        <button type="button" onClick={() => setBanner((value) => !value)}>
          {banner ? "Desktop stage" : "Phone banner"}
        </button>
        <button type="button" onClick={toggleMail}>
          {mailEquipped ? "Unequip chain mail" : "Equip chain mail"}
        </button>
        <button type="button" onClick={startFight}>
          Start encounter
        </button>
      </div>

      <div className={styles.layout} data-banner={banner ? "true" : "false"}>
        <SceneStage
          locationId="loc_harbor_docks"
          locationLabel="Harbor Docks"
          timeOfDay="night"
          weather="clear"
          layout={banner ? "banner" : "stage"}
          combat={stageCombat}
        />
        <div className={styles.story}>
          <p className={styles.notice}>{notice}</p>
          {encounter ? (
            <CombatPanel
              encounter={encounter}
              player={{
                name: player.name,
                hp: player.hp,
                maxHp: player.maxHp,
                ac: player.storedAc,
                spellSlots: player.spellSlots,
                spellSlotsMax: player.spellSlotsMax,
              }}
              inventory={inventory}
              spells={SPELLS}
              onAction={(action) => {
                const result = applyAuthoritativeCombat({
                  memory,
                  player,
                  inventory,
                  spells: SPELLS,
                  command: { type: "act", action },
                  rng: cryptoRng(),
                })
                if (result.refused) {
                  setNotice(result.refused)
                  return
                }
                setMemory(
                  result.encounter.status === "active"
                    ? result.memory
                    : { ...result.memory, combat: result.encounter },
                )
                setPlayer(result.player)
                setInventory(result.inventory)
                setNotice(result.encounter.lastFeedback?.text ?? "")
              }}
              onContinue={() => {
                const mailOn = inventory.find((item) => item.id === "mail")?.equipped ?? false
                const nextBag = START_BAG.map((item) =>
                  item.id === "mail" ? { ...item, equipped: mailOn } : { ...item },
                )
                setMemory({})
                setInventory(nextBag)
                setPlayer({
                  ...START_PLAYER,
                  storedAc: armorClassFromGear(START_PLAYER, nextBag),
                })
                setNotice("The docks are quiet again.")
              }}
            />
          ) : (
            <p className={styles.idle}>No active encounter. The story can continue.</p>
          )}
          <section className={styles.pack} aria-label="Inventory">
            <h2>Pack</h2>
            <ul>
              {pack.map((item) => (
                <li key={item.id}>
                  {item.name}
                  {item.equipped ? " · equipped" : ""}
                  {(item.quantity ?? 1) > 1 ? ` ×${item.quantity}` : ""}
                </li>
              ))}
            </ul>
            <p>
              Gold {player.gold} · XP {player.xp} · AC {player.storedAc}
            </p>
          </section>
        </div>
      </div>
    </div>
  )
}
