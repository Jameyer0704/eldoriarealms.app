/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Refund Policy — Eldoria",
  path: "/refunds",
})

export default function RefundsPage() {
  return (
    <LegalShell title="Refund & Cancellation Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <h2>All sales final</h2>
      <p>
        Subscription fees, Torchlight turn packs, and Keepsake purchases are <strong>non-refundable</strong>. By
        completing checkout you agree that digital access and compute are delivered immediately and that you will not
        receive a refund except where applicable law requires otherwise.
      </p>

      <h2>Cancellation</h2>
      <p>
        You may cancel your subscription at any time from your <a href="/account">Account</a> page. Cancellation is
        instant and self-serve through Stripe&apos;s billing portal. Cancellation stops future renewals; you keep your
        plan&apos;s allowance until the end of the period you already paid for.
      </p>

      <h2>Failed payments</h2>
      <p>
        If a renewal payment fails, we email you and retry. Continued failure downgrades you to the free tier; your
        account and games remain.
      </p>

      <h2>Disputes and chargebacks</h2>
      <p>
        Contact billing@eldoria.app before filing a chargeback. A lost dispute may result in removal of turns or access
        tied to the disputed charge. Our revenue ledger records refunds and disputes for accounting.
      </p>

      <p className="text-muted-foreground">
        Plans pay for AI story turns, scene images, and on-device voice playback.
      </p>
    </LegalShell>
  )
}