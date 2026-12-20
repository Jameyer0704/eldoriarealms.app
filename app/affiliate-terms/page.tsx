/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { affiliateHeroCommissionExample } from "@/lib/affiliates/hero-commission-example"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Affiliate Program Terms — Eldoria",
  path: "/affiliate-terms",
  description:
    "Terms for the Eldoria affiliate program: contractor status, the share of attributed net profit, and the referral window.",
})

export default function AffiliateTermsPage() {
  const example = affiliateHeroCommissionExample()
  return (
    <LegalShell title="Affiliate Program Terms" effective={LEGAL_EFFECTIVE_DATE}>
      <h2>Independent contractor</h2>
      <p>
        You are an independent contractor, not an employee of Eldoria. We may pause, change, or end the affiliate program
        or your participation at any time.
      </p>

      <h2>Your share of net profit</h2>
      <p>
        Unless an admin sets a different rate on your account, you earn twenty-five percent (25%) of the <strong>net profit</strong>{" "}
        we attribute to each referred player for each calendar month. Net profit for a player in a month is subscription
        and pack revenue (excluding tax), minus Stripe processing fees, refunds, disputes, dispute fees, and that
        player&apos;s share of AI costs for the month. We do not deduct company overhead such as hosting, salaries, or
        advertising.
      </p>
      <p>
        Example: a referred player pays {example.paidLabel} in a month. After {example.processingLabel} in processing and{" "}
        {example.aiCostLabel} in AI costs, net profit is {example.netProfitLabel} and your 25% share is {example.shareLabel}{" "}
        for that player for that month.
      </p>

      <h2>Attribution window and term</h2>
      <p>
        We credit the affiliate link that was clicked first within the prior sixty days when the player signs up. Unless
        your account says otherwise, standard affiliates earn on that player for twelve months from signup. Marketing
        directors follow the term shown on their account (including lifetime when set by an admin).
      </p>

      <h2>Holds, minimums, and manual payouts</h2>
      <p>
        Commissions stay in a forty-five-day hold before they become payable. You may request a payout once your payable
        balance is at least $50. Requests are reviewed monthly by a human. Approved amounts are sent by ACH, PayPal, or
        Wise outside this app. <strong>Eldoria does not send funds automatically</strong> when a payout is marked paid in
        the admin console.
      </p>

      <h2>Refunds, disputes, and adjustments</h2>
      <p>
        Refunds and disputes reduce net profit for the player in the month they occur and can carry forward against that
        player. If we already paid you for a month and later numbers are worse, we may adjust a later statement instead
        of changing the paid month&apos;s totals.
      </p>

      <h2>Conduct and disclosures</h2>
      <p>
        No self-referrals. No spam. Do not bid on Eldoria brand terms in paid search. You must follow FTC endorsement
        rules and clearly disclose that you earn from your link. Paste-ready sentence:{" "}
        <em>I earn a commission if you subscribe to Eldoria through my link.</em>
      </p>
      <p>
        Do not market sexual content to anyone under eighteen. Do not use a real person&apos;s likeness without
        permission.
      </p>

      <h2>Tax forms</h2>
      <p>
        U.S. persons must provide a Form W-9 before we approve a payout. Non-U.S. affiliates may be marked as not
        required by an admin.
      </p>

      <h2>Contact</h2>
      <p>support@validatedhire.com</p>
    </LegalShell>
  )
}