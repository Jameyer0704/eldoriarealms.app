import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"

const css = readFileSync("app/globals.css", "utf8")

describe("eldoria design tokens in globals.css", () => {
  it("uses Lyra midnight, ivory, and romance rose values", () => {
    expect(css).toContain("#0E1420")
    expect(css).toContain("#F6ECDC")
    expect(css).toContain("#F0A3B5")
  })

  it("wires romance for Tailwind and keeps focus ring gold-bright", () => {
    expect(css).toContain("--color-romance")
    expect(css).toContain("#FFE4A8")
    expect(css).toMatch(/--ring:\s*var\(--el-gold-bright\)/)
  })

  it("sets 14px radius and Eldoria motion tokens", () => {
    expect(css).toMatch(/--radius:\s*0\.875rem/)
    expect(css).toContain("--el-dur-fast: 160ms")
    expect(css).toContain("--el-dur-base: 240ms")
  })

  it("extends reduced-motion so movement stops and fades stay short", () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\)/)
    expect(css).toMatch(/--el-dur-scene: 160ms/)
    expect(css).toMatch(/\.library-arrive,\s*\n\s*\.bond-swap,\s*\n\s*\.quest-done/)
  })
})