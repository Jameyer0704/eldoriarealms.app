// @vitest-environment jsdom
import fs from "node:fs"
import * as React from "react"
import { hydrateRoot, type Root } from "react-dom/client"
import { renderToString } from "react-dom/server"
import { expect, it, vi } from "vitest"
import { PlayBottomDock } from "@/components/game/play-bottom-dock"

it("keeps the header HP meter before the tale title on small screens", () => {
  const header = fs.readFileSync("components/game/game-header.tsx", "utf8")
  expect(header).toMatch(/aria-label="Hit points"/)
  expect(header.indexOf('aria-label="Hit points"')).toBeLessThan(header.indexOf("<h1"))
})

it("offers one play dock when the saved court can handle the first tap", async () => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const onAction = vi.fn()
  const container = document.body.appendChild(document.createElement("div"))
  const dock = React.createElement(PlayBottomDock, { onAction })
  let root: Root | undefined
  try {
    container.innerHTML = renderToString(dock)
    const satchel =
      [...container.querySelectorAll("button")].find((b) => b.textContent?.includes("Satchel")) ??
      container.querySelector("button")
    expect(satchel).toBeTruthy()
    satchel!.click()
    expect(onAction).not.toHaveBeenCalled()
    await React.act(async () => {
      root = hydrateRoot(container, dock)
    })
    satchel!.click()
    expect(onAction).toHaveBeenCalledWith({ kind: "drawer", tab: "inventory" })
  } finally {
    await React.act(async () => root?.unmount())
    container.remove()
    vi.unstubAllGlobals()
  }
})