import type React from "react"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  ELDORIA_LEGAL_EFFECTIVE,
  ELDORIA_TERMS_VERSION,
} from "./eldoria-meta"
import { formatWholeDollarAmountsInLegalText } from "./format-legal-usd"

const SOURCE_DIR = join(process.cwd(), "lib/legal/source")

function preparePublishedMarkdown(raw: string): string {
  return (
    raw
      .split("\n")
      .filter(
        (line) =>
          !line.startsWith("> **Draft, not reviewed") &&
          !line.includes("Publisher notes (delete before publishing)") &&
          !line.startsWith("**Implementation note") &&
          line !== "---" &&
          !line.startsWith("| Field |") &&
          !line.startsWith("|---|---|") &&
          !line.match(/^\| acceptance_id /),
      )
      .join("\n")
  )
}

function inlineFormat(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    if (match[1] && match[2]) {
      const href = match[2].startsWith("/") ? match[2] : match[2]
      parts.push(
        <a key={key++} href={href}>
          {match[1]}
        </a>,
      )
    } else if (match[3]) {
      parts.push(<strong key={key++}>{match[3]}</strong>)
    }
    last = match.index + match[0].length
  }
  if (last < text.length) parts.push(text.slice(last))
  return parts
}

export function renderPublishedLegalMarkdown(filename: "terms-eldoria.md" | "refund-eldoria.md") {
  const raw = preparePublishedMarkdown(readFileSync(join(SOURCE_DIR, filename), "utf8"))
  const lines = raw.split("\n")
  const nodes: React.ReactNode[] = []
  let i = 0
  let key = 0
  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) {
      i += 1
      continue
    }
    if (line.startsWith("# ")) {
      nodes.push(
        <p key={key++} className="text-xs text-muted-foreground">
          Version {ELDORIA_TERMS_VERSION} · Effective {ELDORIA_LEGAL_EFFECTIVE}
        </p>,
      )
      i += 1
      continue
    }
    if (line.startsWith("## ")) {
      nodes.push(<h2 key={key++}>{line.slice(3)}</h2>)
      i += 1
      continue
    }
    if (line.startsWith("### ")) {
      nodes.push(
        <h3 key={key++} className="font-display text-sm text-foreground mt-4">
          {line.slice(4)}
        </h3>,
      )
      i += 1
      continue
    }
    if (line.startsWith("> ")) {
      nodes.push(
        <p key={key++} className="border-l-2 border-primary/40 pl-3 text-foreground">
          {inlineFormat(formatWholeDollarAmountsInLegalText(line.slice(2)))}
        </p>,
      )
      i += 1
      continue
    }
    if (line.startsWith("|")) {
      i += 1
      while (i < lines.length && lines[i].startsWith("|")) i += 1
      continue
    }
    nodes.push(<p key={key++}>{inlineFormat(formatWholeDollarAmountsInLegalText(line))}</p>)
    i += 1
  }
  return nodes
}

export function publishedLegalMarkdownPlaintext(
  filename: "terms-eldoria.md" | "refund-eldoria.md",
): string {
  return preparePublishedMarkdown(readFileSync(join(SOURCE_DIR, filename), "utf8"))
}