/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { ELDORIA_LEGAL_EFFECTIVE } from "@/lib/legal/eldoria-meta"
import { EldoriaTermsSchedule } from "@/components/legal/eldoria-terms-schedule"
import { renderPublishedLegalMarkdown } from "@/lib/legal/render-published-legal"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Terms of Service — Eldoria",
  path: "/terms",
  description:
    "Terms of service for Eldoria Realms, the free AI fantasy RPG you play in your browser.",
  image: true,
})

export default function TermsPage() {
  return (
    <LegalShell title="Terms of Service" effective={ELDORIA_LEGAL_EFFECTIVE}>
      {renderPublishedLegalMarkdown("terms-eldoria.md")}
      <EldoriaTermsSchedule />
    </LegalShell>
  )
}