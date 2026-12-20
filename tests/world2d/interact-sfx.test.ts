// @vitest-environment jsdom
import { readFileSync } from "node:fs"
import path from "node:path"
import { afterEach, describe, expect, it, vi } from "vitest"
import { AUDIO_MUTE_STORAGE_KEY } from "@/lib/world2d/audio/mute"
import { playWorld2dInteractSfx } from "@/lib/world2d/interact/sfx"

describe("world2d door and chest sfx", () => {
  afterEach(() => {
    window.localStorage.clear()
    vi.unstubAllGlobals()
    vi.restoreAllMocks()
  })

  it("ships the CC0 door and chest clips", () => {
    for (const name of ["door-open", "chest-open"]) {
      for (const ext of ["ogg", "m4a"]) {
        const file = path.join(process.cwd(), "public/world/audio", `${name}.${ext}`)
        expect(readFileSync(file).byteLength).toBeGreaterThan(1000)
      }
    }
  })

  it("plays the door clip unless the world mute preference is set", () => {
    const play = vi.fn(async () => undefined)
    vi.stubGlobal(
      "Audio",
      class {
        volume = 1
        src: string
        constructor(src: string) {
          this.src = src
        }
        play = play
        canPlayType() {
          return "probably"
        }
      },
    )
    playWorld2dInteractSfx("door-open")
    expect(play).toHaveBeenCalledTimes(1)

    window.localStorage.setItem(AUDIO_MUTE_STORAGE_KEY, "1")
    playWorld2dInteractSfx("chest-open")
    expect(play).toHaveBeenCalledTimes(1)
  })

  it("hands location doors and boats through the existing travel resolver", () => {
    const src = readFileSync(path.join(process.cwd(), "components/world2d/world-view-2d-inner.tsx"), "utf8")
    expect(src).toContain("playWorld2dInteractSfx(\"door-open\")")
    expect(src).toContain("playWorld2dInteractSfx(\"chest-open\")")
    expect(src).toContain("source?.locationId")
    expect(src).toContain('"go_through"')
  })
})
