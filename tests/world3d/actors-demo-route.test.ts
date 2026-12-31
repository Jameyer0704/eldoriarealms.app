import { readFileSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

describe("dev actors demo route", () => {
  it("gates the gallery to non-production and noindexes it", () => {
    const page = readFileSync(join(process.cwd(), "app/dev/actors/page.tsx"), "utf8")
    expect(page).toMatch(/NODE_ENV === "production"/)
    expect(page).toMatch(/notFound\(/)
    expect(page).toMatch(/index:\s*false/)
  })

  it("records CC0 sources for actor assets", () => {
    const licenses = readFileSync(join(process.cwd(), "public/models/LICENSES.md"), "utf8")
    expect(licenses).toMatch(/CC0/)
    expect(licenses).toMatch(/quaternius\.com\/packs\/universalbasecharacters/)
    expect(licenses).toMatch(/modularcharacteroutfitsfantasy/)
    expect(licenses).toMatch(/universalanimationlibrary/)
    expect(licenses).toMatch(/characters\/nerissa\.glb/)
    expect(licenses).toMatch(/characters\/anim\/universal\.glb/)
  })
})
