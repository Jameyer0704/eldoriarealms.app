import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("voyage log accessibility and small screens", () => {
  it("keeps native keyboard-operable disclosure semantics", () => {
    const component = read("components/game/voyage-log.tsx")
    expect(component).toMatch(/<details/)
    expect(component).toMatch(/<summary>/)
    expect(component).toMatch(/aria-label="Voyage through Llerivalen"/)
  })

  it("provides clear focus, a generous touch target, and narrow-screen reflow", () => {
    const css = read("components/game/voyage-log.module.css")
    expect(css).toMatch(/summary:focus-visible/)
    expect(css).toMatch(/min-height:\s*max\(48px,\s*2\.75rem\)/)
    expect(css).toMatch(/@media\s*\(max-width:\s*360px\)/)
    expect(css).toMatch(/overflow-wrap:\s*anywhere/)
  })

  it("limits decorative opening motion to users who allow motion", () => {
    const css = read("components/game/voyage-log.module.css")
    expect(css).toMatch(/prefers-reduced-motion:\s*no-preference/)
    expect(css).not.toMatch(/prefers-reduced-motion:\s*reduce[^}]*animation/)
  })
})
