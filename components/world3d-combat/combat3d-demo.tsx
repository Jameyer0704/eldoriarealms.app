"use client"

import { CombatHud } from "@/components/world3d-combat/combat-hud"
import { CombatWorldCanvas } from "@/components/world3d-combat/combat-world-canvas"
import { useCombat3dDemo } from "@/components/world3d-combat/use-combat3d-demo"
import { useReducedMotion } from "@/hooks/useReducedMotion"
import {
  COURTYARD_GRID,
  DEMO_PLAYER_CELL,
  DEMO_THUGS,
  cellToWorld,
} from "@/lib/world3d/combat3d"
import type { CombatSceneState, CombatSceneUnit } from "@/lib/world3d/combat3d"
import styles from "./combat3d.module.css"

function idleUnit(
  id: string,
  name: string,
  team: "player" | "enemy",
  cell: { row: number; col: number },
): CombatSceneUnit {
  return {
    id,
    name,
    team,
    kind: team,
    position: cellToWorld(COURTYARD_GRID, cell, 0),
    cell,
    facing: team === "player" ? 0 : Math.PI,
    hp: team === "player" ? 12 : 10,
    maxHp: team === "player" ? 12 : 10,
    ac: 12,
    anim: "idle",
    active: false,
    highlight: team === "player" ? "ally" : "none",
  }
}

const IDLE_STATE: CombatSceneState = {
  encounterId: "idle",
  status: "active",
  round: 1,
  activeFighterId: null,
  order: [],
  units: [
    idleUnit("demo-hero", "Mira", "player", DEMO_PLAYER_CELL),
    idleUnit(DEMO_THUGS[0]!.template.id, DEMO_THUGS[0]!.template.name, "enemy", DEMO_THUGS[0]!.cell),
    idleUnit(DEMO_THUGS[1]!.template.id, DEMO_THUGS[1]!.template.name, "enemy", DEMO_THUGS[1]!.cell),
  ],
  grid: COURTYARD_GRID,
  reachable: [],
  pathPreview: [],
  attackRange: [],
  spellRange: [],
  aoeCells: [],
  hover: { targetId: null, targetName: null, hitChance: null, inRange: false, label: null },
  selectedTargetId: null,
  targeting: "none",
  pendingSpellId: null,
  camera: { shot: "establish", lookAt: [0, 0.9, 0], followIds: [], distance: 16, height: 12 },
  floats: [],
  banner: { text: "Harbor courtyard", tone: "player" },
  outcome: null,
  animByActorId: {},
  moveLeft: 6,
  critFlash: false,
  lastFeedback: null,
  encounter: {
    id: "idle",
    registered: true,
    ownerPlayerId: "demo-hero",
    revision: 0,
    seed: "",
    status: "active",
    round: 1,
    turnIndex: 0,
    order: [],
    fighters: [],
    playerDefending: false,
    lastRoll: null,
    lastFeedback: null,
    loot: [],
    gold: 0,
    xp: 0,
  },
}

export function Combat3dDemo() {
  const reduced = useReducedMotion()
  const combat = useCombat3dDemo(reduced)

  return (
    <div
      className={styles.shell}
      data-testid="combat3d-root"
      data-reachable={combat.state?.reachable.length ?? 0}
      data-move-left={combat.session?.moveLeft ?? 0}
      data-path={combat.state?.pathPreview.length ?? 0}
      data-aoe={combat.state?.aoeCells.length ?? 0}
      data-hover-id={combat.session?.hoveredTargetId ?? ""}
    >
      <CombatWorldCanvas
        state={combat.state ?? IDLE_STATE}
        onHoverCell={combat.session ? combat.onHoverCell : undefined}
        onClickCell={combat.session ? combat.onClickCell : undefined}
        onSelectUnit={combat.session ? combat.onSelectUnit : undefined}
        onHoverUnit={combat.session ? combat.onHoverUnit : undefined}
      />

      {!combat.session ? (
        <button type="button" className={styles.start} data-testid="combat3d-start" onClick={combat.start}>
          Start courtyard fight
        </button>
      ) : combat.state ? (
        <CombatHud
          session={combat.session}
          state={combat.state}
          onAction={combat.onAction}
          onEndTurn={combat.onEndTurn}
          onContinue={combat.reset}
        />
      ) : null}
    </div>
  )
}
