import Link from "next/link"
import { SiteFooter } from "@/components/legal/site-footer"

export function PublicShell({
  title,
  kicker,
  children,
  playHref = "/",
  playLabel = "Play free",
  playClassName = "min-h-11",
}: {
  title: string
  kicker: string
  children: React.ReactNode
  playHref?: string
  playLabel?: string
  playClassName?: string
}) {
  return (
    <div className="min-h-dvh bg-arcane grain text-foreground overflow-x-hidden">
      <div className="relative z-10 max-w-2xl mx-auto px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(1.5rem,env(safe-area-inset-bottom))] space-y-6">
        <Link
          href="/"
          className="inline-flex items-center min-h-11 text-sm text-muted-foreground hover:text-primary transition-colors"
        >
          Back to Eldoria
        </Link>
        <header>
          <p className="eyebrow text-xs text-muted-foreground">{kicker}</p>
          <h1 className="font-display text-3xl font-bold text-gilt tracking-wide mt-1">{title}</h1>
          <div className="divider-ornate w-40 mt-3" />
        </header>
        {children}
        <Link
          href={playHref}
          className={`inline-flex items-center justify-center px-4 btn-ember border-0 font-display w-full sm:w-auto text-center text-base ${playClassName}`}
        >
          {playLabel}
        </Link>
        <SiteFooter />
      </div>
    </div>
  )
}