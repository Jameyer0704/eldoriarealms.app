import Link from "next/link"
import { CookiePreferencesButton } from "./cookie-preferences-button"

const FOOTER_LINKS = [
  { href: "/terms", label: "Terms" },
  { href: "/privacy", label: "Privacy" },
  { href: "/cookies", label: "Cookies" },
  { href: "/acceptable-use", label: "Acceptable Use" },
  { href: "/content-policy", label: "Content Policy" },
  { href: "/refunds", label: "Refunds" },
  { href: "/dmca", label: "DMCA" },
  { href: "/ai-disclosure", label: "AI Disclosure" },
  { href: "/affiliate-terms", label: "Affiliates" },
  { href: "/world", label: "World" },
  { href: "/worlds", label: "Worlds" },
  { href: "/guides", label: "Guides" },
  { href: "/pricing", label: "Pricing" },
  { href: "/faq", label: "FAQ" },
  { href: "/account", label: "Account" },
] as const

export function SiteFooter() {
  return (
    <footer className="mt-10 border-t border-primary/15 px-4 pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
      <nav className="flex flex-wrap items-center justify-center gap-x-4 gap-y-2 max-w-2xl mx-auto">
        {FOOTER_LINKS.map((link) => (
          <Link
            key={link.href}
            href={link.href}
            className="inline-flex items-center min-h-11 text-xs text-muted-foreground hover:text-primary transition-colors"
          >
            {link.label}
          </Link>
        ))}
        <CookiePreferencesButton />
      </nav>
    </footer>
  )
}