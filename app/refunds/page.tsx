/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { ELDORIA_REFUND_VERSION } from "@/lib/legal/eldoria-meta"
import { publicPageMetadata } from "@/lib/seo/public-routes"
import { RefundPolicyBody } from "./refund-policy-body"

export const metadata = publicPageMetadata({
  title: "Refund Policy — Eldoria",
  path: "/refunds",
})

export default function RefundsPage() {
  return (
    <LegalShell
      title="Refund & Cancellation Policy"
      effective="December 14, 2026"
      version={ELDORIA_REFUND_VERSION}
    >
      <RefundPolicyBody />
    </LegalShell>
  )
}
