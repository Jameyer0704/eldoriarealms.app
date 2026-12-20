import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const CLIENT_ENTRY_ROOTS = ["app", "components", "hooks", "lib"]

function isDirectory(p: string) {
  try {
    return statSync(p).isDirectory()
  } catch {
    return false
  }
}

function listSourceFiles(dir: string, out: string[] = []): string[] {
  if (!isDirectory(dir)) return out
  for (const name of readdirSync(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue
    const full = path.join(dir, name)
    if (isDirectory(full)) listSourceFiles(full, out)
    else if (/\.(tsx?|jsx?|mjs|cjs)$/.test(name)) out.push(full)
  }
  return out
}

function isUseClientFile(abs: string): boolean {
  const head = readFileSync(abs, "utf8").slice(0, 400)
  return /^\s*["']use client["']/m.test(head)
}

function resolveImport(fromFile: string, spec: string): string | null {
  if (!spec.startsWith("@/")) return null
  const rel = spec.slice(2)
  const base = path.join(ROOT, rel)
  const exts = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"]
  for (const ext of exts) {
    const candidate = base + ext
    try {
      if (statSync(candidate).isFile()) return candidate
    } catch {
      /* try next */
    }
  }
  return null
}

function parseStaticImports(source: string): string[] {
  const specs: string[] = []
  const patterns = [
    /import\s+[^'"]+['"]([^'"]+)['"]/g,
    /import\s*\(\s*['"]([^'"]+)['"]\s*\)/g,
    /export\s+[^'"]+['"]([^'"]+)['"]/g,
  ]
  for (const re of patterns) {
    let m: RegExpExecArray | null
    while ((m = re.exec(source)) !== null) specs.push(m[1]!)
  }
  return specs
}

function isUseServerBoundary(abs: string): boolean {
  const head = readFileSync(abs, "utf8").slice(0, 400)
  return /^\s*["']use server["']/m.test(head)
}

function referralClientRoots(): string[] {
  const clientFiles = CLIENT_ENTRY_ROOTS.flatMap((d) => listSourceFiles(path.join(ROOT, d))).filter(isUseClientFile)
  return clientFiles.filter((abs) => {
    const src = readFileSync(abs, "utf8")
    return (
      abs.endsWith("components/growth/invite-friend-card.tsx") ||
      /player-referral-math/.test(src)
    )
  })
}

function chainsFromRoots(roots: string[], stop: (file: string, chain: string[]) => boolean): string[][] {
  const chains: string[][] = []
  const visited = new Set<string>()
  const q: Array<{ file: string; chain: string[] }> = roots.map((file) => ({
    file,
    chain: [path.relative(ROOT, file)],
  }))

  while (q.length) {
    const { file, chain } = q.shift()!
    if (visited.has(file)) continue
    visited.add(file)

    if (stop(file, chain)) {
      chains.push(chain)
      continue
    }
    if (isUseServerBoundary(file)) continue

    const src = readFileSync(file, "utf8")
    for (const spec of parseStaticImports(src)) {
      const resolved = resolveImport(file, spec)
      if (resolved && !visited.has(resolved)) {
        q.push({ file: resolved, chain: [...chain, path.relative(ROOT, resolved)] })
      }
    }
  }
  return chains
}

function referralChainsReachingCrypto(): string[][] {
  return chainsFromRoots(
    referralClientRoots(),
    (file) => file.includes("player-referral-crypto") || file.includes("player-referral.ts"),
  )
}

describe("player referral client bundle (import graph)", () => {
  it("has no client import chain from invite UI to player-referral-crypto", () => {
    const chains = referralChainsReachingCrypto()
    expect(chains).toEqual([])
  })

  it("keeps invite UI on client-safe math only", () => {
    const card = readFileSync("components/growth/invite-friend-card.tsx", "utf8")
    expect(card).toMatch(/player-referral-math/)
    expect(card).not.toMatch(/player-referral-crypto/)
  })
})