import { describe, expect, it } from "vitest"
import fs from "node:fs"

describe("terms reaccept dialog", () => {
  it("uses panel-ornate without breaking dialog fixed centering", () => {
    const css = fs.readFileSync("app/globals.css", "utf8")
    expect(css).toMatch(/\[data-slot="dialog-content"\]\.panel-ornate/)
    expect(css).toMatch(/position:\s*fixed/)
    const dialog = fs.readFileSync("components/legal/terms-reaccept-dialog.tsx", "utf8")
    expect(dialog).toMatch(/panel-ornate/)
    expect(dialog).toMatch(/max-h-\[min\(88dvh/)
    expect(dialog).not.toMatch(/Terms of Service[^"]+changed/i)
  })
})