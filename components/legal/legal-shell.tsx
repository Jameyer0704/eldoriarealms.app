import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { SiteFooter } from "./site-footer"

export function LegalShell({
  title,
  effective,
  version,
  children,
}: {
  title: string
  effective: string
  version?: string
  children: React.ReactNode
}) {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground">
      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,calc(1.5rem+var(--eldoria-cookie-banner-height,0px)+env(safe-area-inset-bottom)))] space-y-8">
        <div className="flex items-center justify-between">
          <Link href="/" className="inline-flex items-center min-h-11 text-sm text-muted-foreground hover:text-primary transition-colors">
            <ArrowLeft className="size-3.5 mr-1.5" />
            Back to Eldoria
          </Link>
          <span className="eyebrow">Living Realms</span>
        </div>

        <header>
          <h1 className="font-display text-3xl font-bold text-gilt tracking-wide">{title}</h1>
          <p className="text-xs text-muted-foreground mt-2">
            {version ? `Version ${version} · ` : null}Effective {effective}
          </p>
          <div className="divider-ornate w-40 mt-3" />
        </header>

        <article className="prose-legal space-y-5 text-sm leading-relaxed text-muted-foreground [&_h2]:font-display [&_h2]:text-base [&_h2]:text-foreground [&_h2]:mt-7 [&_h2]:mb-2 [&_strong]:text-foreground [&_a]:text-primary [&_a]:underline [&_table]:w-full [&_td]:align-top [&_td]:py-1 [&_th]:text-left">
          {children}
        </article>

        <SiteFooter />
      </div>
    </div>
  )
}