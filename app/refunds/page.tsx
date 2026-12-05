import { LegalShell } from "@/components/legal/legal-shell"

export const metadata = { title: "Refund Policy — Eldoria" }

export default function RefundsPage() {
  return (
    <LegalShell title="Refund &amp; Cancellation Policy" updated="June 2026">
      <h2>Cancellation</h2>
      <p>
        You may cancel your subscription at any time from your <a href="/account">Account</a> page.
        Cancellation stops future renewals; you keep your plan&apos;s features and AI-turn allowance
        until the end of the period you have already paid for.
      </p>

      <h2>Refunds</h2>
      <p>
        Subscription fees are generally non-refundable once a billing period has begun, because AI
        compute is consumed as you play. We will, however, issue a refund or credit when:
      </p>
      <p>
        <strong>·</strong> you were charged due to a billing error on our part;
        <br />
        <strong>·</strong> a sustained Service outage prevented you from playing for a meaningful
        portion of the period; or
        <br />
        <strong>·</strong> you cancelled but were charged for a renewal you did not intend, and
        consumed little or no allowance in the new period.
      </p>

      <h2>How to request</h2>
      <p>
        Email billing@eldoria.app from your account email within 14 days of the charge, including
        the approximate date and reason. We respond within 5 business days.
      </p>

      <h2>Turn packs</h2>
      <p>
        One-time turn packs are added to your account when Stripe confirms the payment, and they are
        spent after your included allowance. The same refund rules apply: compute is consumed as you
        play, so a pack that has been used is generally not refunded. If we refund a pack, the
        unused turns from that pack are removed.
      </p>

      <h2>Failed payments</h2>
      <p>
        If a renewal payment fails, we notify you by email and retry automatically. If it continues
        to fail, your subscription is downgraded to the free tier; your account and games remain.
      </p>

      <h2>Chargebacks</h2>
      <p>
        Please contact us before initiating a chargeback — we can usually resolve billing issues
        faster directly.
      </p>
    </LegalShell>
  )
}
