import type React from "react"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import {
  ELDORIA_LEGAL_EFFECTIVE,
  ELDORIA_SITE_LABEL,
  ELDORIA_SUPPORT_EMAIL,
  ELDORIA_TERMS_VERSION,
} from "./eldoria-meta"

const SOURCE_DIR = join(process.cwd(), "lib/legal/source")

function applyLegalSubstitutions(raw: string): string {
  return (
    raw
      .replace(/\[PLACEHOLDER: support email\. The addresses now in the repo pages are not ours and must be replaced\]/g, ELDORIA_SUPPORT_EMAIL)
      .replace(/\[PLACEHOLDER: support email[^\]]*\]/g, ELDORIA_SUPPORT_EMAIL)
      .replace(/\[PLACEHOLDER: date\]/g, ELDORIA_LEGAL_EFFECTIVE)
      .replace(/v0-dungeons-and-dragons-game-silk\.vercel\.app \[CONFIRM: final domain\]/g, ELDORIA_SITE_LABEL)
      .replace(/\[CONFIRM: final domain\]/g, "")
      .replace(
        /\[PLACEHOLDER: legal entity name[^\]]*\]/g,
        "Jaden Meyer, a sole proprietor doing business as ValidatedHire",
      )
      .replace(/\[PLACEHOLDER: governing law state\]/g, "Georgia")
      .replace(/\[PLACEHOLDER: cancel path\]/g, "/account")
      .replace(/\[PLACEHOLDER: 5\]/g, "[PLACEHOLDER: 5]")
      .replace(/\(10 months billed\) \[CONFIRM\]/g, "(10 months billed)")
      .replace(
        /If we cancel a purchase for that reason, we refund the unused part of the paid period(\. Nothing in this section limits section 6\.)?/g,
        "We may flag purchases for review when billing details indicate a non-US location; completed purchases are not automatically refunded solely for that reason.",
      )
      .replace(
        /\*\*Payment disputes \(chargebacks\)\.\*\*[\s\S]*?(?=\n\*\*Checkout agreement\*\*|\n## |\n\*\*Account sign-up\*\*|$)/m,
        `**Payment disputes (chargebacks).** Please contact us first at ${ELDORIA_SUPPORT_EMAIL}. Asking your bank to review a charge is your right. We will not suspend your account or penalize you for filing a dispute.\n\n`,
      )
      // Remove draft banner lines and publisher notes
      .split("\n")
      .filter(
        (line) =>
          !line.startsWith("> **Draft, not reviewed") &&
          !line.startsWith("> **Placeholder operator") &&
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
  const raw = applyLegalSubstitutions(readFileSync(join(SOURCE_DIR, filename), "utf8"))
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
      nodes.push(
        <h2 key={key++}>{line.slice(3)}</h2>,
      )
      i += 1
      continue
    }
    if (line.startsWith("### ")) {
      nodes.push(<h3 key={key++} className="font-display text-sm text-foreground mt-4">{line.slice(4)}</h3>)
      i += 1
      continue
    }
    if (line.startsWith("> ")) {
      nodes.push(
        <p key={key++} className="border-l-2 border-primary/40 pl-3 text-foreground">
          {inlineFormat(line.slice(2))}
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
    nodes.push(<p key={key++}>{inlineFormat(line)}</p>)
    i += 1
  }
  return nodes
}