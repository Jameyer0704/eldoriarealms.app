import Link from "next/link"
import { CookiePreferencesButton } from "./cookie-preferences-button"

const EXPLORE = [
  { href: "/worlds", label: "Worlds" },
  { href: "/guides", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
] as const

const HELP = [
  { href: "/faq", label: "FAQ" },
  { href: "/account", label: "Account" },
  { href: "/affiliate-terms", label: "Affiliates" },
] as const

const LEGAL = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
  { href: "/acceptable-use", label: "Acceptable Use" },
  { href: "/content-policy", label: "Content Policy" },
  { href: "/refunds", label: "Refunds" },
  { href: "/dmca", label: "DMCA" },
  { href: "/ai-disclosure", label: "AI Disclosure" },
] as const

function LinkList({ title, links }: { title: string; links: readonly { href: string; label: string }[] }) {
  return (
    <div className="min-w-0 space-y-2">
      <h2 className="font-display text-base text-foreground">{title}</h2>
      <ul className="space-y-1">
        {links.map((link) => (
          <li key={link.href}>
            <Link
              href={link.href}
              className="inline-flex min-h-11 min-w-11 items-center text-base text-muted-foreground hover:text-foreground"
            >
              {link.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}

function Columns() {
  return (
    <>
      <LinkList title="Explore" links={EXPLORE} />
      <LinkList title="Help" links={HELP} />
      <LinkList title="Legal" links={LEGAL} />
    </>
  )
}

export function SiteFooter({ mobileExpanded = false }: { mobileExpanded?: boolean }) {
  return (
    <footer className="mt-16 border-t border-border px-4 pt-8 pb-[max(1rem,env(safe-area-inset-bottom))]">
      {mobileExpanded ? (
        <div className="md:hidden space-y-6">
          <Columns />
          <CookiePreferencesButton />
        </div>
      ) : (
        <details className="md:hidden">
          <summary className="flex min-h-11 cursor-pointer list-none items-center text-base text-muted-foreground [&::-webkit-details-marker]:hidden">
            Explore, help, and legal
          </summary>
          <div className="mt-4 space-y-6">
            <Columns />
            <CookiePreferencesButton />
          </div>
        </details>
      )}
      <nav className="mx-auto hidden max-w-5xl gap-8 md:grid md:grid-cols-3" aria-label="Footer">
        <Columns />
      </nav>
      <div className="mx-auto mt-6 hidden max-w-5xl justify-start md:flex">
        <CookiePreferencesButton />
      </div>
      <p className="mx-auto mt-6 max-w-5xl text-base text-muted-foreground">A ValidatedHire product</p>
    </footer>
  )
}
