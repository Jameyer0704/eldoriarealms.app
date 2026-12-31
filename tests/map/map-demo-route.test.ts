import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

describe("dev map demo route", () => {
  it("gates the gallery to non-production and noindexes it", () => {
    const page = readFileSync(join(process.cwd(), "app/dev/map/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
  })

  it("exports MapDrawer for the GameBoard drawer slot", () => {
    const index = readFileSync(join(process.cwd(), "components/explore/map/index.ts"), "utf8")
    expect(index).toMatch(/export \{ MapDrawer \}/)
    expect(index).toMatch(/MapDrawerProps/)
  })
})
