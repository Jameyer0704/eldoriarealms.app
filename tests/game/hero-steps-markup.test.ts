import { describe, expect, it } from "vitest"
import fs from "node:fs"

function read(rel: string): string {
  return fs.readFileSync(rel, "utf8")
}

describe("hero steps", () => {
  it("uses one filled action and keeps the phone shell", () => {
    const steps = read("components/character/hero-steps.tsx")
    expect(steps).toMatch(/Choose your hero/)
    expect(steps).toMatch(/Continue/)
    expect(steps).toMatch(/Name your hero/)
    expect(steps).toMatch(/Customize/)
    expect(steps).not.toMatch(/Step 1 of 6/)
    expect(steps).toMatch(/min-h-\[100dvh\]/)
    expect(steps).toMatch(/overflow-x-hidden/)
    expect(steps).toMatch(/PrimaryAction/)
    expect(steps).toMatch(/Next/)
    expect(steps).toMatch(/Begin/)
    expect(steps).toMatch(/Randomize/)
    expect(steps).toMatch(/safe-area-inset-top/)
    expect(steps).not.toMatch(/mature|adult|nsfw|erotica|18\+|21\+/)
    expect(steps).not.toMatch(/overflow-x-auto|whitespace-nowrap|md:text-sm/)
    const creator = read("components/character-creator.tsx")
    expect(creator).toMatch(/<HeroSteps/)
    expect(creator).toMatch(/hero: selectionForPreset/)
    const preview = read("app/dev/hero-preview/page.tsx")
    expect(preview).toMatch(/NODE_ENV === "production"/)
    expect(preview).toMatch(/notFound\(\)/)
  })
})