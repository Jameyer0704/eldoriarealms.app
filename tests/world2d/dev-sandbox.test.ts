import { readFileSync } from "node:fs"
import path from "node:path"
import { describe, expect, it, vi } from "vitest"

vi.mock("next/navigation", () => ({
  notFound: () => {
    throw new Error("NOT_FOUND")
  },
}))

describe("world2d sandbox retirement", () => {
  it("404s the retired Phaser sandbox page", async () => {
    const { default: DevWorld2dPage } = await import("@/app/dev/world2d/page")
    expect(() => DevWorld2dPage()).toThrow("NOT_FOUND")
  })

  it("does not ship the Phaser sandbox host", () => {
    expect(() =>
      readFileSync(path.join(process.cwd(), "components/world2d/world2d-dev-sandbox.tsx"), "utf8"),
    ).toThrow()
    const page = readFileSync(path.join(process.cwd(), "app/dev/world2d/page.tsx"), "utf8")
    expect(page).toMatch(/notFound/)
    expect(page).not.toMatch(/from ["']phaser["']|world-view-2d/)
  })
})
