import type { ReactNode } from "react"

export const GAME_SHELL_DRAWERS = [
  "map",
  "inventory",
  "character",
  "journal",
  "settings",
] as const

export type GameShellDrawerId = (typeof GAME_SHELL_DRAWERS)[number]

export type GameShellSlots = {
  header?: ReactNode
  stage?: ReactNode
  story?: ReactNode
  composer?: ReactNode
  nav?: ReactNode
  help?: ReactNode
  dialogue?: ReactNode
  drawers?: Partial<Record<GameShellDrawerId, ReactNode>>
}

export type GameShellHeaderModel = {
  heroName: string
  heroSrc?: string
  place: string
  hp: string
  gold: string
}
