import { describe, expect, it } from "vitest"
import { audio } from "@/lib/audio"
import { readFileSync } from "node:fs"
import { join } from "node:path"

describe("game audio public API", () => {
  it("exports audio.emit and a React hook", () => {
    expect(typeof audio.emit).toBe("function")
    const hook = readFileSync(join(process.cwd(), "lib/audio/use-audio.ts"), "utf8")
    expect(hook).toMatch(/export function useAudio/)
    const index = readFileSync(join(process.cwd(), "lib/audio/index.ts"), "utf8")
    expect(index).toMatch(/export \{ useAudio \}/)
    expect(index).toMatch(/audio\.emit|export const audio/)
  })
})
