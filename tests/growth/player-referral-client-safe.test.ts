import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const CLIENT_ENTRY_ROOTS = ["app", "components", "hooks", "lib"]
const CRYPTO_TAIL = "lib/growth/player-referral-crypto.ts"

export type FixtureGraph = Record<
  string,
  { imports: string[]; inlineNodeCrypto?: boolean; useServer?: boolean }
>

/** Walk runtime import edges; skip import type–only statements and type-only specifiers. */
export function parseRuntimeImportSpecs(source: string): string[] {
  const specs: string[] = []
  const fromRe =
    /^\s*import\s+(?!type\s)(?:[\w*{][\s\S]*?)\s+from\s+["']([^"']+)["']/gm
  let m: RegExpExecArray | null
  while ((m = fromRe.exec(source)) !== null) specs.push(m[1]!)
  const sideEffect = /^\s*import\s+["']([^"']+)["']/gm
  while ((m = sideEffect.exec(source)) !== null) specs.push(m[1]!)
  const dynamicRe = /import\s*\(\s*["']([^"']+)["']\s*\)/g
  while ((m = dynamicRe.exec(source)) !== null) specs.push(m[1]!)
  const exportFrom = /^\s*export\s+(?!type\s)(?:[\w*{][\s\S]*?)\s+from\s+["']([^"']+)["']/gm
  while ((m = exportFrom.exec(source)) !== null) specs.push(m[1]!)
  return specs
}

export function resolveImportSpec(fromFile: string, spec: string): string | null {
  if (spec === "server-only" || spec === "node:crypto") return null
  const tryFile = (base: string) => {
    const exts = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx"]
    for (const ext of exts) {
      const candidate = base + ext
      try {
        if (statSync(candidate).isFile()) return candidate
      } catch {
        /* next */
      }
    }
    return null
  }
  if (spec.startsWith("@/")) return tryFile(path.join(ROOT, spec.slice(2)))
  if (spec.startsWith(".")) return tryFile(path.resolve(path.dirname(fromFile), spec))
  return null
}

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

function isUseServerBoundary(abs: string): boolean {
  const head = readFileSync(abs, "utf8").slice(0, 400)
  return /^\s*["']use server["']/m.test(head)
}

function isServerModule(abs: string): boolean {
  const head = readFileSync(abs, "utf8").slice(0, 400)
  return (
    /^\s*["']use server["']/m.test(head) ||
    /^\s*import\s+["']server-only["']/m.test(head)
  )
}

/** BFS from every use client entry; chains that reach player-referral-crypto.ts. */
export function clientRuntimeChainsToReferralCrypto(): string[][] {
  const clientFiles = CLIENT_ENTRY_ROOTS.flatMap((d) => listSourceFiles(path.join(ROOT, d))).filter(isUseClientFile)
  const chains: string[][] = []
  const visited = new Set<string>()
  const q = clientFiles.map((file) => ({ file, chain: [path.relative(ROOT, file)] }))

  while (q.length) {
    const { file, chain } = q.shift()!
    if (visited.has(file)) continue
    visited.add(file)

    if (isUseServerBoundary(file) || isServerModule(file)) continue

    const src = readFileSync(file, "utf8")
    if (file.replace(/\\/g, "/").endsWith(CRYPTO_TAIL)) {
      chains.push(chain)
      continue
    }

    for (const spec of parseRuntimeImportSpecs(src)) {
      const resolved = resolveImportSpec(file, spec)
      if (resolved && !visited.has(resolved)) {
        q.push({ file: resolved, chain: [...chain, path.relative(ROOT, resolved)] })
      }
    }
  }
  return chains
}

/** use client files must not import node:crypto directly (runtime bundle hazard). */
export function useClientFilesImportingNodeCrypto(): string[] {
  const clientFiles = CLIENT_ENTRY_ROOTS.flatMap((d) => listSourceFiles(path.join(ROOT, d))).filter(isUseClientFile)
  return clientFiles
    .filter((f) => /\bfrom\s+["']node:crypto["']/.test(readFileSync(f, "utf8")))
    .map((f) => path.relative(ROOT, f))
}

export function fixtureChainsToCrypto(
  roots: string[],
  graph: FixtureGraph,
): string[][] {
  const chains: string[][] = []
  const visited = new Set<string>()
  const q = roots.map((id) => ({ id, chain: [id] }))
  while (q.length) {
    const { id, chain } = q.shift()!
    if (visited.has(id)) continue
    visited.add(id)
    const node = graph[id]
    if (!node) continue
    if (node.useServer) continue
    if (node.inlineNodeCrypto || id === "crypto") {
      chains.push(chain)
      continue
    }
    for (const target of node.imports) {
      if (!visited.has(target)) q.push({ id: target, chain: [...chain, target] })
    }
  }
  return chains
}

describe("player referral client bundle (import graph)", () => {
  it("has no runtime import chain from any use client file to player-referral-crypto", () => {
    expect(clientRuntimeChainsToReferralCrypto()).toEqual([])
  })

  it("has no use client file that directly imports node:crypto", () => {
    expect(useClientFilesImportingNodeCrypto()).toEqual([])
  })

  it("detects a synthetic violating chain in an in-memory fixture graph", () => {
    const graph: FixtureGraph = {
      "client/root.tsx": { imports: ["client/mid.ts"] },
      "client/mid.ts": { imports: ["crypto"] },
      crypto: { imports: [] },
    }
    expect(fixtureChainsToCrypto(["client/root.tsx"], graph)).toEqual([
      ["client/root.tsx", "client/mid.ts", "crypto"],
    ])
    expect(fixtureChainsToCrypto(["client/root.tsx"], { ...graph, "client/mid.ts": { imports: [] } })).toEqual([])

    const nodeGraph: FixtureGraph = {
      "client/bad.tsx": { imports: [], inlineNodeCrypto: true },
    }
    expect(fixtureChainsToCrypto(["client/bad.tsx"], nodeGraph)).toEqual([["client/bad.tsx"]])
  })
})