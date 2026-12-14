import { describe, expect, it } from "vitest"
import { readFileSync, readdirSync, statSync } from "node:fs"
import { join } from "node:path"
import { publishedLegalMarkdownPlaintext } from "@/lib/legal/render-published-legal"

const BRACKET_TAG = /\[(?:PLACEHOLDER|CONFIRM|DECISION)[^\]]*\]/

function walkFiles(dir: string, exts: Set<string>, out: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const path = join(dir, name)
    const st = statSync(path)
    if (st.isDirectory()) {
      walkFiles(path, exts, out)
      continue
    }
    const ext = name.includes(".") ? name.slice(name.lastIndexOf(".")) : ""
    if (exts.has(ext)) out.push(path)
  }
  return out
}

describe("Eldoria published legal copy has no bracket placeholders", () => {
  const repoRoot = process.cwd()

  it("has no PLACEHOLDER, CONFIRM, or DECISION tags under app/ and lib/legal/", () => {
    const roots = [join(repoRoot, "app"), join(repoRoot, "lib/legal")]
    const files = roots.flatMap((root) => walkFiles(root, new Set([".ts", ".tsx", ".md"])))
    const offenders: string[] = []
    for (const file of files) {
      const text = readFileSync(file, "utf8")
      if (BRACKET_TAG.test(text)) offenders.push(file.replace(`${repoRoot}/`, ""))
    }
    expect(offenders).toEqual([])
  })

  it("has no bracket tags in rendered terms and refund markdown", () => {
    for (const name of ["terms-eldoria.md", "refund-eldoria.md"] as const) {
      const text = publishedLegalMarkdownPlaintext(name)
      expect(text, name).not.toMatch(BRACKET_TAG)
    }
  })
})