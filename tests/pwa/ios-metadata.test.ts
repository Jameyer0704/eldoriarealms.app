import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("iOS PWA metadata", () => {
  it("keeps the Safari viewport and standalone manifest in agreement", () => {
    const layout = read("app/layout.tsx")
    expect(layout).toMatch(/viewportFit:\s*"cover"/)
    expect(layout).toMatch(/themeColor:\s*"#0d0d14"/)
    expect(layout).toMatch(/capable:\s*true/)
    expect(layout).toMatch(/statusBarStyle:\s*"black-translucent"/)
    expect(layout).toMatch(/title:\s*"Eldoria"/)
    expect(layout).not.toMatch(/maximumScale|userScalable/)
    expect(layout).toMatch(/telephone:\s*false/)
    expect(layout).toMatch(/min-h-\[100dvh\]/)
    expect(layout).toMatch(/overflow-x-hidden/)

    const manifest = read("app/manifest.ts")
    expect(manifest).toMatch(/display:\s*"standalone"/)
    expect(manifest).toMatch(/theme_color:\s*"#0d0d14"/)
    expect(manifest).toMatch(/background_color:\s*"#0d0d14"/)
    expect(manifest).toMatch(/lang:\s*"en-US"/)
    expect(manifest).toMatch(/"games"/)
    expect(manifest).toMatch(/"entertainment"/)
    expect(manifest).not.toMatch(/512x512/)
  })
})