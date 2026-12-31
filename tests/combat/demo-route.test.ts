import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

describe("dev combat demo route", () => {
  it("gates the gallery to non-production and noindexes it", () => {
    const page = readFileSync(join(process.cwd(), "app/dev/combat/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
  })
})
