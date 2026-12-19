import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("mature opt-in account UI", () => {
  it("uses Mature Mode copy only on the account control with 44px targets", () => {
    const ui = read("components/account/mature-opt-in.tsx")
    expect(ui).toMatch(/Mature Mode \(18\+\)/)
    expect(ui).toMatch(/Turn on Mature Mode\?/)
    expect(ui).toMatch(/MATURE_ATTESTATION_CHECKBOX_TEXT/)
    expect(ui).toMatch(/type="checkbox"/)
    expect(ui).not.toMatch(/checked=\{true\}/)
    const css = read("components/account/mature-opt-in.module.css")
    expect(css).toMatch(/min-height: 2\.75rem/)
    expect(read("app/account/account-client.tsx")).toMatch(/MatureOptInControl/)
    expect(read("app/page.tsx")).not.toMatch(/MatureOptInControl/)
    expect(read("lib/seo/public-routes.ts")).not.toMatch(/Mature Mode/)
  })
})