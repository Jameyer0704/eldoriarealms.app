// @vitest-environment jsdom
import * as React from "react"
import { createRoot } from "react-dom/client"
import { expect, it, vi } from "vitest"
import GameSessionError from "@/app/game/[sessionId]/error"

it("logs the server digest without game details and retries with a fresh server render", async () => {
  vi.stubGlobal("React", React)
  vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
  const host = document.createElement("div")
  const root = createRoot(host)
  const log = vi.spyOn(console, "error").mockImplementation(() => {})
  const retry = vi.fn()
  const error = Object.assign(new Error("private adventure text"), { digest: "123456" })
  const props = { error, unstable_retry: retry }
  try {
    await React.act(async () => root.render(React.createElement(GameSessionError, props)))
    expect(JSON.stringify(log.mock.calls)).toContain("123456")
    expect(JSON.stringify(log.mock.calls)).not.toContain("private adventure text")
    await React.act(async () => host.querySelector("button")!.click())
    expect(retry).toHaveBeenCalledOnce()
  } finally {
    await React.act(async () => root.unmount())
    log.mockRestore()
    vi.unstubAllGlobals()
  }
})
