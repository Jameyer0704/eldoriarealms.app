import type React from "react"
import { formatWholeDollarAmountsInLegalText } from "@/lib/legal/format-legal-usd"
import { publishedLegalMarkdownPlaintext } from "@/lib/legal/render-published-legal"

function inlineFormat(text: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  const regex = /\[([^\]]+)\]\(([^)]+)\)|\*\*([^*]+)\*\*/g
  let last = 0
  let match: RegExpExecArray | null
  let key = 0
  while ((match = regex.exec(text)) !== null) {
    if (match.index > last) parts.push(text.slice(last, match.index))
    if (match[1] && match[2]) {
      parts.push(
        <a key={key++} href={match[2]}>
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

/** Renders the published refund policy without stamping the Terms version. */
export function RefundPolicyBody() {
  const raw = publishedLegalMarkdownPlaintext("refund-eldoria.md")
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
      i += 1
      continue
    }
    if (line.startsWith("**Version:**")) {
      const rest = line
        .split("|")
        .map((part) => part.trim())
        .filter((part) => !part.startsWith("**Version:**") && !part.startsWith("**Effective:**"))
        .join(" | ")
      if (rest) {
        nodes.push(<p key={key++}>{inlineFormat(formatWholeDollarAmountsInLegalText(rest))}</p>)
      }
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
