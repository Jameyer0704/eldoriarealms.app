"use client"

import { Canvas } from "@react-three/fiber"
import { ContactShadows } from "@react-three/drei"
import { CombatActors } from "@/components/world3d-combat/combat-actors"
import { CombatCamera } from "@/components/world3d-combat/combat-camera"
import { CombatFloats, RangeRings } from "@/components/world3d-combat/combat-fx"
import { CombatGridOverlay } from "@/components/world3d-combat/combat-grid-overlay"
import { Courtyard } from "@/components/world3d-combat/courtyard"
import { worldToCell } from "@/lib/world3d/combat3d"
import type { CombatSceneState, GridCell } from "@/lib/world3d/combat3d"
import styles from "./combat3d.module.css"

export type CombatWorldCanvasProps = {
  state: CombatSceneState
  onHoverCell?: (cell: GridCell | null) => void
  onClickCell?: (cell: GridCell) => void
  onSelectUnit?: (id: string) => void
  onHoverUnit?: (id: string | null) => void
}

function GroundPicker({
  state,
  onHoverCell,
  onClickCell,
}: {
  state: CombatSceneState
  onHoverCell?: (cell: GridCell | null) => void
  onClickCell?: (cell: GridCell) => void
}) {
  const width = state.grid.cols * state.grid.cellSize
  const depth = state.grid.rows * state.grid.cellSize
  return (
    <mesh
      rotation={[-Math.PI / 2, 0, 0]}
      position={[0, 0.01, 0]}
      onPointerMove={(event) => {
        event.stopPropagation()
        onHoverCell?.(worldToCell(state.grid, event.point.x, event.point.z))
      }}
      onPointerOut={() => onHoverCell?.(null)}
      onClick={(event) => {
        event.stopPropagation()
        const cell = worldToCell(state.grid, event.point.x, event.point.z)
        if (cell) onClickCell?.(cell)
      }}
    >
      <planeGeometry args={[width, depth]} />
      <meshBasicMaterial transparent opacity={0} depthWrite={false} />
    </mesh>
  )
}

export function CombatWorldCanvas({
  state,
  onHoverCell,
  onClickCell,
  onSelectUnit,
  onHoverUnit,
}: CombatWorldCanvasProps) {
  return (
    <div className={styles.canvasWrap}>
      <Canvas
        shadows
        dpr={[1, 1.75]}
        camera={{ position: [10, 11, 12], fov: 42, near: 0.1, far: 80 }}
        gl={{ antialias: true }}
      >
        <color attach="background" args={["#1a140f"]} />
        <fog attach="fog" args={["#1a140f", 18, 38]} />
        <hemisphereLight args={["#f6d7a8", "#243044", 0.72]} />
        <directionalLight
          castShadow
          position={[8, 14, 6]}
          intensity={1.5}
          color="#ffd7a1"
          shadow-mapSize-width={1024}
          shadow-mapSize-height={1024}
        />
        <CombatCamera cue={state.camera} />
        <Courtyard grid={state.grid} />
        <CombatGridOverlay state={state} />
        <RangeRings state={state} />
        <CombatActors units={state.units} onSelect={onSelectUnit} onHover={onHoverUnit} />
        <CombatFloats floats={state.floats} />
        <ContactShadows opacity={0.4} scale={28} blur={2.4} far={8} />
        <GroundPicker state={state} onHoverCell={onHoverCell} onClickCell={onClickCell} />
      </Canvas>
    </div>
  )
}
