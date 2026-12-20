import { readdirSync, readFileSync, statSync } from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

const ROOT = process.cwd()
const CLIENT_ENTRY_ROOTS = ["app", "components", "hooks", "lib"]
const CRYPTO_TAIL = "lib/growth/player-referral-crypto.ts"

/**
 * Import forms this static walker does NOT model (non-exhaustive):
 * - CommonJS require() and require.resolve()
 * - Dynamic import() with a non-literal specifier (template literal, variable)
 * - Package imports (node_modules entry points, package.json "exports" / subpath patterns)
 * - tsconfig "paths" aliases other than @/ (this repo's @/* → project root)
 * - .mjs / .cjs resolution and "type": "module" edge cases
 * - CSS, assets, and other non-TS module specifiers
 * - Transitive node:crypto pulled in only inside third-party packages (we flag node:crypto
 *   as a direct import edge and chains ending at player-referral-crypto.ts, not every dep tree)
 */

export interface ImportWalkerFs {
  rootDir: string
  readFile(absPath: string): string
  isFile(absPath: string): boolean
  isDirectory(absPath: string): boolean
  readdir(absPath: string): string[]
  relativeToRoot(absPath: string): string
  join(...segments: string[]): string
  resolveRelative(fromFile: string, spec: string): string
}

export function createDiskImportWalkerFs(rootDir: string = ROOT): ImportWalkerFs {
  return {
    rootDir,
    readFile: (p) => readFileSync(p, "utf8"),
    isFile: (p) => {
      try {
        return statSync(p).isFile()
      } catch {
        return false
      }
    },
    isDirectory: (p) => {
      try {
        return statSync(p).isDirectory()
      } catch {
        return false
      }
    },
    readdir: (p) => readdirSync(p),
    relativeToRoot: (p) => path.relative(rootDir, p),
    join: (...s) => path.join(...s),
    resolveRelative: (fromFile, spec) => path.resolve(path.dirname(fromFile), spec),
  }
}

/** In-memory project tree; keys are forward-slash paths relative to rootDir. */
export function createMemoryImportWalkerFs(
  files: Record<string, string>,
  rootDir: string = "/virtual-root",
): ImportWalkerFs {
  const norm = (rel: string) => rel.replace(/\\/g, "/").replace(/^\.\//, "")
  const map = new Map<string, string>()
  for (const [k, v] of Object.entries(files)) map.set(norm(k), v)

  return {
    rootDir,
    readFile: (abs) => {
      const rel = norm(path.relative(rootDir, abs))
      const text = map.get(rel)
      if (text === undefined) throw new Error(`missing virtual file ${rel}`)
      return text
    },
    isFile: (abs) => map.has(norm(path.relative(rootDir, abs))),
    isDirectory: (abs) => {
      const rel = norm(path.relative(rootDir, abs))
      if (rel === "" || rel === ".") return true
      const prefix = rel.endsWith("/") ? rel : `${rel}/`
      return [...map.keys()].some((k) => k.startsWith(prefix) || k.includes(`${rel}/`))
    },
    readdir: (abs) => {
      const rel = norm(path.relative(rootDir, abs))
      const prefix = rel ? `${rel}/` : ""
      const names = new Set<string>()
      for (const k of map.keys()) {
        if (!k.startsWith(prefix)) continue
        const rest = k.slice(prefix.length)
        const seg = rest.split("/")[0]
        if (seg) names.add(seg)
      }
      return [...names]
    },
    relativeToRoot: (abs) => norm(path.relative(rootDir, abs)),
    join: (...s) => path.join(...s),
    resolveRelative: (fromFile, spec) => path.resolve(path.dirname(fromFile), spec),
  }
}

/** Remove // and block comments without altering string/template literal contents. */
export function stripCommentsPreservingStrings(source: string): string {
  let out = ""
  let i = 0
  while (i < source.length) {
    const ch = source[i]!
    if (ch === '"' || ch === "'") {
      const quote = ch
      out += ch
      i++
      while (i < source.length) {
        const c = source[i]!
        if (c === "\\" && i + 1 < source.length) {
          out += c + source[i + 1]
          i += 2
          continue
        }
        if (c === quote) {
          out += c
          i++
          break
        }
        out += c
        i++
      }
      continue
    }
    if (ch === "`") {
      out += ch
      i++
      while (i < source.length) {
        const c = source[i]!
        if (c === "\\" && i + 1 < source.length) {
          out += c + source[i + 1]
          i += 2
          continue
        }
        if (c === "`") {
          out += c
          i++
          break
        }
        if (c === "$" && source[i + 1] === "{") {
          out += "${"
          i += 2
          let depth = 1
          while (i < source.length && depth > 0) {
            const t = source[i]!
            if (t === "{") depth++
            else if (t === "}") depth--
            if (depth > 0) out += t
            i++
          }
          continue
        }
        out += c
        i++
      }
      continue
    }
    if (ch === "/" && source[i + 1] === "*") {
      i += 2
      while (i < source.length - 1 && !(source[i] === "*" && source[i + 1] === "/")) i++
      i += 2
      out += " "
      continue
    }
    if (ch === "/" && source[i + 1] === "/") {
      while (i < source.length && source[i] !== "\n") i++
      continue
    }
    out += ch
    i++
  }
  return out
}

function isTypeOnlyNamedImportClause(clause: string): boolean {
  const trimmed = clause.trim()
  const braceStart = trimmed.indexOf("{")
  if (braceStart === -1) return false
  const braceEnd = trimmed.lastIndexOf("}")
  if (braceEnd <= braceStart) return false
  const inner = trimmed.slice(braceStart + 1, braceEnd)
  const parts = inner
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0)
  if (parts.length === 0) return false
  return parts.every((p) => /^type\s+/.test(p))
}

/** Walk runtime import edges; skip import type and inline-type-only named imports. */
export function parseRuntimeImportSpecs(source: string): string[] {
  const stripped = stripCommentsPreservingStrings(source)
  const specs: string[] = []
  let m: RegExpExecArray | null

  const fromRe = /\bimport\s+(?!type\b)([\s\S]*?)\s+from\s+["']([^"']+)["']/g
  while ((m = fromRe.exec(stripped)) !== null) {
    if (isTypeOnlyNamedImportClause(m[1]!)) continue
    specs.push(m[2]!)
  }

  const sideEffect = /\bimport\s+["']([^"']+)["']/g
  while ((m = sideEffect.exec(stripped)) !== null) {
    const idx = m.index
    const after = stripped.slice(idx + m[0].length).trimStart()
    if (after.startsWith("from ")) continue
    specs.push(m[1]!)
  }

  const dynamicRe = /\bimport\s*\(\s*["']([^"']+)["']\s*\)/g
  while ((m = dynamicRe.exec(stripped)) !== null) specs.push(m[1]!)

  const exportFrom = /\bexport\s+(?!type\b)(?:[\w*{][\s\S]*?)\s+from\s+["']([^"']+)["']/g
  while ((m = exportFrom.exec(stripped)) !== null) specs.push(m[1]!)

  const exportStar = /\bexport\s+\*\s+from\s+["']([^"']+)["']/g
  while ((m = exportStar.exec(stripped)) !== null) specs.push(m[1]!)

  return specs
}

function candidateBases(basePath: string): string[] {
  const bases = [basePath]
  if (basePath.endsWith(".js")) bases.unshift(basePath.slice(0, -3))
  else if (basePath.endsWith(".jsx")) bases.unshift(basePath.slice(0, -4))
  return [...new Set(bases)]
}

export function resolveImportSpec(
  fromFile: string,
  spec: string,
  fs: ImportWalkerFs,
): string | null {
  if (spec === "server-only" || spec === "node:crypto") return null

  const tryFile = (base: string) => {
    const suffixes = ["", ".ts", ".tsx", ".js", ".jsx", "/index.ts", "/index.tsx", "/index.js"]
    for (const rootBase of candidateBases(base)) {
      for (const suffix of suffixes) {
        const candidate = rootBase + suffix
        if (fs.isFile(candidate)) return candidate
      }
    }
    return null
  }

  if (spec.startsWith("@/")) {
    return tryFile(fs.join(fs.rootDir, spec.slice(2)))
  }
  if (spec.startsWith(".")) {
    return tryFile(fs.resolveRelative(fromFile, spec))
  }
  return null
}

function listSourceFiles(fs: ImportWalkerFs, dir: string, out: string[] = []): string[] {
  if (!fs.isDirectory(dir)) return out
  for (const name of fs.readdir(dir)) {
    if (name === "node_modules" || name.startsWith(".")) continue
    const full = fs.join(dir, name)
    if (fs.isDirectory(full)) listSourceFiles(fs, full, out)
    else if (/\.(tsx?|jsx?|mjs|cjs)$/.test(name)) out.push(full)
  }
  return out
}

function fileHead(fs: ImportWalkerFs, abs: string): string {
  return fs.readFile(abs).slice(0, 500)
}

function isUseClientFile(fs: ImportWalkerFs, abs: string): boolean {
  return /^\s*["']use client["']/m.test(fileHead(fs, abs))
}

/** Next.js replaces "use server" modules with RPC stubs at the client boundary — do not traverse into them. */
function isUseServerBoundary(fs: ImportWalkerFs, abs: string): boolean {
  return /^\s*["']use server["']/m.test(fileHead(fs, abs))
}

function normalizeRel(rel: string): string {
  return rel.replace(/\\/g, "/")
}

function isCryptoTargetFile(relOrAbs: string, cryptoTail: string): boolean {
  return normalizeRel(relOrAbs).endsWith(cryptoTail)
}

export type ReferralCryptoWalkerOptions = {
  fs?: ImportWalkerFs
  cryptoTail?: string
  clientRoots?: string[]
}

/**
 * BFS from every "use client" entry under clientRoots.
 * Targets: player-referral-crypto.ts and direct node:crypto import edges.
 * Checks the crypto target before any boundary skip.
 * Skips expanding "use server" action modules only.
 * Continues through import "server-only" modules so chains like client → referral.ts → crypto are found.
 */
export function clientRuntimeChainsToReferralCrypto(
  opts: ReferralCryptoWalkerOptions = {},
): string[][] {
  const fs = opts.fs ?? createDiskImportWalkerFs()
  const cryptoTail = opts.cryptoTail ?? CRYPTO_TAIL
  const roots = opts.clientRoots ?? CLIENT_ENTRY_ROOTS.map((d) => fs.join(fs.rootDir, d))

  const clientFiles = roots.flatMap((d) => listSourceFiles(fs, d)).filter((f) => isUseClientFile(fs, f))
  const chains: string[][] = []
  const visited = new Set<string>()
  const q = clientFiles.map((file) => ({ file, chain: [fs.relativeToRoot(file)] }))

  while (q.length) {
    const { file, chain } = q.shift()!
    if (visited.has(file)) continue
    visited.add(file)

    const rel = normalizeRel(fs.relativeToRoot(file))
    if (isCryptoTargetFile(rel, cryptoTail)) {
      chains.push(chain)
      continue
    }

    if (isUseServerBoundary(fs, file)) continue

    const src = fs.readFile(file)

    for (const spec of parseRuntimeImportSpecs(src)) {
      if (spec === "node:crypto") {
        chains.push([...chain, "node:crypto"])
        continue
      }

      const resolved = resolveImportSpec(file, spec, fs)
      if (!resolved) continue

      const resolvedRel = normalizeRel(fs.relativeToRoot(resolved))
      if (isCryptoTargetFile(resolvedRel, cryptoTail)) {
        chains.push([...chain, resolvedRel])
        continue
      }

      if (!visited.has(resolved)) {
        q.push({ file: resolved, chain: [...chain, resolvedRel] })
      }
    }
  }
  return chains
}

/** "use client" files that directly import node:crypto (literal specifier only). */
export function useClientFilesImportingNodeCrypto(
  fs: ImportWalkerFs = createDiskImportWalkerFs(),
): string[] {
  const roots = CLIENT_ENTRY_ROOTS.map((d) => fs.join(fs.rootDir, d))
  const clientFiles = roots.flatMap((d) => listSourceFiles(fs, d)).filter((f) => isUseClientFile(fs, f))
  return clientFiles
    .filter((f) => /\bfrom\s+["']node:crypto["']/.test(fs.readFile(f)))
    .map((f) => fs.relativeToRoot(f))
}

const VIRTUAL_CRYPTO_BODY = `import "server-only"
export function secret() { return "nope" }
`

const VIRTUAL_REFERRAL_BODY = `import "server-only"
import "@/lib/growth/player-referral-crypto"
export function serverOnlyReferral() {}
`

function plantedMemoryFs(extra: Record<string, string>) {
  const cryptoPath = "lib/growth/player-referral-crypto.ts"
  return createMemoryImportWalkerFs({
    [cryptoPath]: VIRTUAL_CRYPTO_BODY,
    "lib/growth/player-referral.ts": VIRTUAL_REFERRAL_BODY,
    ...extra,
  })
}

describe("player referral client bundle (import graph)", () => {
  it("has no runtime import chain from any use client file to player-referral-crypto", () => {
    expect(clientRuntimeChainsToReferralCrypto()).toEqual([])
  })

  it("has no use client file that directly imports node:crypto", () => {
    expect(useClientFilesImportingNodeCrypto()).toEqual([])
  })

  it("detects planted violating chains via the same walker on an in-memory virtual FS", () => {
    const cryptoTail = "lib/growth/player-referral-crypto.ts"
    const cryptoAt = (chain: string[]) => chain[chain.length - 1]?.endsWith(cryptoTail)
    const hasChain = (chains: string[][], root: string) =>
      chains.some((c) => c[0] === root && cryptoAt(c))

    const run = (files: Record<string, string>) =>
      clientRuntimeChainsToReferralCrypto({
        fs: plantedMemoryFs(files),
        cryptoTail,
        clientRoots: ["/virtual-root/components", "/virtual-root/app"],
      })

    // (a) relative path to crypto
    expect(
      hasChain(
        run({
          "components/violation-a.tsx": `"use client"
import "../lib/growth/player-referral-crypto"
`,
        }),
        "components/violation-a.tsx",
      ),
    ).toBe(true)

    // (b) @/ alias
    expect(
      hasChain(
        run({
          "components/violation-b.tsx": `"use client"
import "@/lib/growth/player-referral-crypto"
`,
        }),
        "components/violation-b.tsx",
      ),
    ).toBe(true)

    // (c) relative re-export barrel
    expect(
      hasChain(
        run({
          "components/violation-c.tsx": `"use client"
import "./barrel-c"
`,
          "components/barrel-c.ts": `export { secret } from "../lib/growth/player-referral-crypto"
`,
        }),
        "components/violation-c.tsx",
      ),
    ).toBe(true)

    // (d) index.ts barrel with export *
    expect(
      hasChain(
        run({
          "components/violation-d.tsx": `"use client"
import "@/lib/growth/zz-idx"
`,
          "lib/growth/zz-idx/index.ts": `export * from "../player-referral-crypto"
`,
        }),
        "components/violation-d.tsx",
      ),
    ).toBe(true)

    // (e) unrelated new client file
    expect(
      hasChain(
        run({
          "components/unrelated-e.tsx": `"use client"
import "@/lib/growth/player-referral-crypto"
`,
        }),
        "components/unrelated-e.tsx",
      ),
    ).toBe(true)

    // (f) dynamic import()
    expect(
      hasChain(
        run({
          "components/violation-f.tsx": `"use client"
async function load() {
  await import("../lib/growth/player-referral-crypto")
}
`,
        }),
        "components/violation-f.tsx",
      ),
    ).toBe(true)

    // M7: client → server-only referral module → crypto
    expect(
      hasChain(
        run({
          "components/violation-m7.tsx": `"use client"
import "@/lib/growth/player-referral"
`,
        }),
        "components/violation-m7.tsx",
      ),
    ).toBe(true)

    // .js suffix specifier resolves to .ts source (TS bundler style)
    expect(
      hasChain(
        run({
          "components/violation-js.tsx": `"use client"
import "./crypto-bridge.js"
`,
          "components/crypto-bridge.ts": `import "@/lib/growth/player-referral-crypto"
export const bridge = true
`,
        }),
        "components/violation-js.tsx",
      ),
    ).toBe(true)

    // U3: block comment before import on the same line
    expect(
      hasChain(
        run({
          "components/violation-u3.tsx": `"use client"
/* probe */ import "@/lib/growth/player-referral-crypto"
`,
        }),
        "components/violation-u3.tsx",
      ),
    ).toBe(true)

    // U4: import not first statement on the line
    expect(
      hasChain(
        run({
          "components/violation-u4.tsx": `"use client"
const q = 1; import "@/lib/growth/player-referral-crypto"
`,
        }),
        "components/violation-u4.tsx",
      ),
    ).toBe(true)

    // U9: comment inside import() parentheses
    expect(
      hasChain(
        run({
          "components/violation-u9.tsx": `"use client"
async function load() {
  await import(/* webpackChunkName: "x" */ "@/lib/growth/player-referral-crypto")
}
`,
        }),
        "components/violation-u9.tsx",
      ),
    ).toBe(true)

    const cleanFs = plantedMemoryFs({
      "components/clean-type.tsx": `"use client"
import type { secret } from "@/lib/growth/player-referral-crypto"
`,
      "components/clean-inline-type.tsx": `"use client"
import { type secret } from "@/lib/growth/player-referral-crypto"
`,
      "components/clean-safe.tsx": `"use client"
import "@/lib/content/items"
`,
      "components/clean-action.tsx": `"use client"
import { grantReward } from "./server-action"
`,
      "components/server-action.ts": `"use server"
import "@/lib/growth/player-referral-crypto"
export async function grantReward() {}
`,
      "lib/content/items.ts": `export const items = []
`,
    })

    const cleanChains = clientRuntimeChainsToReferralCrypto({
      fs: cleanFs,
      cryptoTail,
      clientRoots: ["/virtual-root/components"],
    })
    expect(cleanChains).toEqual([])
  })
})