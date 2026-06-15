import Link from "next/link"
import { ArrowLeft } from "lucide-react"

const LEGAL_LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/refunds", label: "Refunds" },
  { href: "/content-policy", label: "Content Policy" },
]

export function LegalShell({
  title,
  updated,
  children,
}: {
  title: string
  updated: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-2xl mx-auto px-4 py-10 space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center text-sm text-muted-foreground hover:text-primary transition-colors">
            <ArrowLeft className="size-3.5 mr-1.5" />
            Back to Eldoria
          </Link>
          <span className="eyebrow">Living Realms</span>
        </div>

        <header>
          <h1 className="font-display text-3xl font-bold text-gilt tracking-wide">{title}</h1>
          <p className="text-xs text-muted-foreground mt-2">Last updated {updated}</p>
          <div className="divider-ornate w-40 mt-3" />
        </header>

        <article className="prose-legal space-y-5 text-sm leading-relaxed text-muted-foreground [&_h2]:font-display [&_h2]:text-base [&_h2]:text-foreground [&_h2]:mt-7 [&_h2]:mb-2 [&_strong]:text-foreground [&_a]:text-primary [&_a]:underline">
          {children}
        </article>

        <nav className="flex flex-wrap gap-4 pt-6 border-t border-primary/15 text-xs">
          {LEGAL_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="text-muted-foreground hover:text-primary transition-colors">
              {l.label}
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
