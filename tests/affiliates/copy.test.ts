import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const root = path.join(process.cwd())

function readFile(rel: string): string {
  return fs.readFileSync(path.join(root, rel), "utf8")
}

function readDirRecursive(rel: string): string {
  const abs = path.join(root, rel)
  if (!fs.existsSync(abs)) return ""
  const parts: string[] = []
  const walk = (dir: string) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, ent.name)
      if (ent.isDirectory()) walk(p)
      else if (/\.(tsx|ts|jsx|js)$/.test(ent.name)) parts.push(fs.readFileSync(p, "utf8"))
    }
  }
  walk(abs)
  return parts.join("\n")
}

const banned = /mature|nsfw|21\+|21 years/i

describe("affiliate public copy", () => {
  it("never uses restricted age or content labels on affiliate surfaces", () => {
    const blobs = [
      readFile("app/affiliate-terms/page.tsx"),
      readFile("app/affiliates/page.tsx"),
      readDirRecursive("components/affiliates"),
      readDirRecursive("app/r"),
    ].join("\n")
    expect(blobs).not.toMatch(banned)
  })
})