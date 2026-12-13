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
      <h2>Cancellation</h2>
      <p>
        You may cancel your subscription at any time from your <a href="/account">Account</a> page. Cancellation stops
        future renewals; you keep your plan&apos;s allowance until the end of the period you already paid for.
      </p>

      <h2>Refunds</h2>
      <p>
        Subscription fees are generally non-refundable once a billing period has begun because AI compute is consumed as
        you play. We will issue a refund or credit when you were charged due to our billing error, a sustained outage
        blocked meaningful play, or an unintended renewal where you used little allowance in the new period.
      </p>

      <h2>How to request</h2>
      <p>
        Email billing@eldoria.app from your account email within 14 days of the charge with the date and reason. We
        respond within 5 business days.
      </p>

      <h2>Turn packs</h2>
      <p>
        Turn packs add banked turns after your included allowance. If we refund a pack, unused turns from that pack are
        removed.
      </p>

      <h2>Failed payments</h2>
      <p>
        If a renewal payment fails, we email you and retry. Continued failure downgrades you to the free tier; your
        account and games remain.
      </p>

      <h2>Disputes and chargebacks</h2>
      <p>
        Contact billing@eldoria.app before filing a chargeback. A lost dispute or refund reverses turns granted from that
        pack. Our revenue ledger records refunds and disputes for accounting.
      </p>

      <p className="text-muted-foreground">
        Plans pay for turns, scene images, and on-device voice playback — not for optional content modes.
      </p>
    </LegalShell>
  )
}