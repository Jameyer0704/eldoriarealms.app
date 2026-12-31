"use client"

import dynamic from "next/dynamic"

const Combat3dDemo = dynamic(
  () => import("@/components/world3d-combat/combat3d-demo").then((mod) => mod.Combat3dDemo),
  {
    ssr: false,
    loading: () => (
      <div style={{ minHeight: "100dvh", background: "#0e1420", color: "#f6ecdc", padding: 24 }}>
        Loading courtyard…
      </div>
    ),
  },
)

export function Combat3dDemoLoader() {
  return <Combat3dDemo />
}
