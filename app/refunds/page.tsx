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
  description:
    "Eldoria sales are final except where the law requires a refund, such as a defective product, a duplicate charge, or a billing error.",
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
