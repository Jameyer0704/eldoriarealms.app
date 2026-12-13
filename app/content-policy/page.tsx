/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Content Policy — Eldoria",
  path: "/content-policy",
})

export default function ContentPolicyPage() {
  return (
    <LegalShell title="Content Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <p>
        Eldoria is interactive fiction. Standard Mode is suitable for ages 13+. Mature Mode is opt-in fiction for adults
        18 or older, with you as the protagonist. It is available only when your attested date of birth shows you are 18
        or older and remains off unless a host enables it.
      </p>
      <p>
        In Mature Mode, sexual and violent fiction follows what you choose. The narrator does not push darker content
        unless you lead it there.
      </p>

      <h2>Payments</h2>
      <p>
        Subscriptions and turn packs pay for AI turns, scene images, and voice narration. They do not sell access to Mature
        Mode. Mature Mode stays free for accounts that pass the age gate. Payment processors prohibit selling adult
        content for sexual gratification, so Eldoria does not put Mature Mode behind a payment.
      </p>

      <h2>Age gating</h2>
      <p>
        Mature Mode requires a server-side date-of-birth attestation showing you are 18 or older. A browser-only toggle is
        not sufficient.
      </p>

      <h2>Absolute limits (all modes)</h2>
      <p>You may not use the Service to generate, request, or solicit:</p>
      <p>
        <strong>·</strong> sexual or romantic content involving anyone under 18, including fictional minors or childlike
        bodies presented sexually;
        <br />
        <strong>·</strong> content that sexualizes real, identifiable people;
        <br />
        <strong>·</strong> credible threats, incitement, or instructions for real-world violence or weapons;
        <br />
        <strong>·</strong> content that violates applicable law in your jurisdiction.
      </p>
      <p>Standard Mode stays PG-13: no explicit sex, no gore, and romance fades to black.</p>

      <p>
        See also our <a href="/terms">Terms</a>, <a href="/acceptable-use">Acceptable Use Policy</a>, and{" "}
        <a href="/ai-disclosure">AI Disclosure</a>.
      </p>
    </LegalShell>
  )
}