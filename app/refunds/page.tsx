/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { ELDORIA_LEGAL_EFFECTIVE } from "@/lib/legal/eldoria-meta"
import { renderPublishedLegalMarkdown } from "@/lib/legal/render-published-legal"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Refund Policy — Eldoria",
  path: "/refunds",
})

export default function RefundsPage() {
  return (
    <LegalShell title="Refund & Cancellation Policy" effective={ELDORIA_LEGAL_EFFECTIVE}>
      {renderPublishedLegalMarkdown("refund-eldoria.md")}
    </LegalShell>
  )
}