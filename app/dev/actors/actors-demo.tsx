"use client"

import { Canvas } from "@react-three/fiber"
import { OrbitControls } from "@react-three/drei"
import { useEffect, useMemo, useState } from "react"
import type { ActorSpec, AnimState } from "@/lib/world3d/types"
import { Actor } from "@/lib/world3d/actors/Actor"
import { ActorWorldProvider } from "@/lib/world3d/actors/actor-context"
import { ANIM_STATES } from "@/lib/world3d/actors/clips"
import type { Pathfinder } from "@/lib/world3d/actors/pathfinder"

const CAST: Array<Omit<ActorSpec, "position" | "anim">> = [
  { id: "player", kind: "player", modelId: "player.fighter", displayName: "Fighter" },
  { id: "player-wizard", kind: "player", modelId: "player.wizard", displayName: "Wizard" },
  { id: "player-rogue", kind: "player", modelId: "player.rogue", displayName: "Rogue" },
  { id: "player-ranger", kind: "player", modelId: "player.ranger", displayName: "Ranger" },
  { id: "player-barbarian", kind: "player", modelId: "player.barbarian", displayName: "Barbarian" },
  { id: "player-knight", kind: "player", modelId: "player.knight", displayName: "Knight" },
  { id: "nerissa", kind: "npc", modelId: "npc.nerissa", displayName: "Nerissa Solis" },
  { id: "cael", kind: "npc", modelId: "npc.cael", displayName: "Lord Cael Maren" },
  { id: "kael", kind: "npc", modelId: "npc.kael", displayName: "Kael Thornmantle" },
  { id: "merchant", kind: "npc", modelId: "npc.townsfolk.merchant", displayName: "Merchant" },
  { id: "fisher", kind: "npc", modelId: "npc.townsfolk.fisher", displayName: "Fisher" },
  { id: "guard", kind: "npc", modelId: "npc.townsfolk.guard", displayName: "Harbor Guard" },
  { id: "innkeep", kind: "npc", modelId: "npc.townsfolk.innkeep", displayName: "Innkeep" },
  { id: "thug", kind: "enemy", modelId: "enemy.dock-thug", displayName: "Dock Thug" },
  { id: "bruiser", kind: "enemy", modelId: "enemy.thug", displayName: "Harbor Bruiser" },
  { id: "skel-minion", kind: "enemy", modelId: "enemy.skeleton.minion", displayName: "Skeleton" },
  { id: "skel-warrior", kind: "enemy", modelId: "enemy.skeleton.warrior", displayName: "Skeleton Warrior" },
  { id: "skel-rogue", kind: "enemy", modelId: "enemy.skeleton.rogue", displayName: "Skeleton Rogue" },
  { id: "skel-mage", kind: "enemy", modelId: "enemy.skeleton.mage", displayName: "Skeleton Mage" },
]

const straightPathfinder: Pathfinder = {
  findPath: (_from, to) => [to],
}

function Ground() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[22, 64]} />
      <meshStandardMaterial color="#4a3828" roughness={0.9} />
    </mesh>
  )
}

function Scene({ anim }: { anim: AnimState }) {
  const actors = useMemo<ActorSpec[]>(() => {
    const cols = 5
    const rows = Math.ceil(CAST.length / cols)
    return CAST.map((entry, index) => {
      const row = Math.floor(index / cols)
      const col = index % cols
      const rowCount = Math.min(cols, CAST.length - row * cols)
      const x = (col - (rowCount - 1) / 2) * 3.15
      const z = (row - (rows - 1) / 2) * 3.9
      return {
        ...entry,
        position: [x, 0, z] as [number, number, number],
        facing: 0,
        anim,
        scale: 1.08,
      }
    })
  }, [anim])

  return (
    <>
      <color attach="background" args={["#1c1612"]} />
      <fog attach="fog" args={["#1c1612", 24, 42]} />
      <ambientLight intensity={0.38} color="#ffe6c4" />
      <hemisphereLight args={["#ffe2b8", "#2a3344", 0.95]} />
      <directionalLight
        castShadow
        position={[7, 12, 6]}
        intensity={2.15}
        color="#ffd7a1"
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
      />
      <directionalLight position={[-7, 5, 9]} intensity={0.85} color="#9ec4ff" />
      <pointLight position={[-5, 3.4, 3]} intensity={28} color="#ffb15a" distance={22} />
      <pointLight position={[6, 3.1, -2]} intensity={20} color="#ffcf8a" distance={20} />
      <Ground />
      <ActorWorldProvider
        value={{
          pathfinder: straightPathfinder,
          playerPosition: null,
          showNameplates: true,
        }}
      >
        {actors.map((spec) => (
          <Actor key={spec.id} spec={spec} />
        ))}
      </ActorWorldProvider>
      <OrbitControls target={[0, 1.05, 0.15]} maxPolarAngle={Math.PI / 2.1} minDistance={7} maxDistance={26} />
    </>
  )
}

export function ActorsDemo() {
  const [anim, setAnim] = useState<AnimState>("idle")
  const [cycle, setCycle] = useState(true)

  return (
    <div style={{ minHeight: "100vh", background: "#120e0b", color: "#f3e6c4" }}>
      <header
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: 8,
          alignItems: "center",
          padding: "12px 16px",
          borderBottom: "1px solid rgba(232,196,122,0.2)",
        }}
      >
        <strong style={{ marginRight: 8 }}>Eldoria actors</strong>
        {ANIM_STATES.map((state) => (
          <button
            key={state}
            type="button"
            onClick={() => {
              setCycle(false)
              setAnim(state)
            }}
            style={{
              background: anim === state ? "#c9a24a" : "#2a2118",
              color: anim === state ? "#1a1410" : "#f3e6c4",
              border: "1px solid rgba(232,196,122,0.35)",
              borderRadius: 999,
              padding: "4px 10px",
              cursor: "pointer",
            }}
          >
            {state}
          </button>
        ))}
        <button
          type="button"
          onClick={() => setCycle((value) => !value)}
          style={{
            marginLeft: "auto",
            background: "#2a2118",
            color: "#f3e6c4",
            border: "1px solid rgba(232,196,122,0.35)",
            borderRadius: 999,
            padding: "4px 10px",
            cursor: "pointer",
          }}
        >
          {cycle ? "Pause cycle" : "Cycle anims"}
        </button>
      </header>
      <div style={{ height: "calc(100vh - 58px)" }}>
        <Canvas shadows camera={{ position: [0, 5.4, 16.2], fov: 37 }}>
          <Scene anim={anim} />
        </Canvas>
      </div>
      <CycleDriver cycle={cycle} anim={anim} onAnim={setAnim} />
    </div>
  )
}

function CycleDriver({
  cycle,
  anim,
  onAnim,
}: {
  cycle: boolean
  anim: AnimState
  onAnim: (state: AnimState) => void
}) {
  useEffect(() => {
    if (!cycle) return
    const id = window.setInterval(() => {
      const index = ANIM_STATES.indexOf(anim)
      onAnim(ANIM_STATES[(index + 1) % ANIM_STATES.length])
    }, 2400)
    return () => window.clearInterval(id)
  }, [anim, cycle, onAnim])
  return null
}
