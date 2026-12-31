"use client"

import dynamic from "next/dynamic"

const LevelsViewer = dynamic(() => import("./levels-viewer").then((mod) => mod.LevelsViewer), {
  ssr: false,
  loading: () => <p style={{ padding: 24, color: "#f6ecdc" }}>Loading level viewer…</p>,
})

export function LevelsDevClient() {
  return <LevelsViewer />
}
