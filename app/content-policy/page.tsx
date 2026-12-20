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
  description:
    "Rules for fiction on Eldoria, including age checks, what a story may include, and how payments relate to play.",
})

export default function ContentPolicyPage() {
  return (
    <LegalShell title="Content Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <p>
        Eldoria is interactive fiction. Standard Mode is suitable for ages 13+. Mature Mode is opt-in fiction for adults
        18 or older, with you as the protagonist. It is available only when your attested date of birth shows you are 18
        or older and remains off unless you turn it on on your Account page.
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
        Mature Mode requires a server-side date-of-birth attestation showing you are 18 or older and a separate opt-in with
        attestation. A browser-only toggle is not sufficient.
      </p>

      <h2>Mature Mode</h2>
      <p>
        Mature Mode is for signed-in adults 18 or older who turn it on. Explicit sexual content is text only; images are not
        explicit. All characters in sexual content are fictional, 21 or older, clearly adult, and consenting.
      </p>

      <h2>Prohibited</h2>
      <p>
        Sexual or romantic content involving anyone under 21, or a character who appears young or is framed as a minor,
        student, or teen; non-consensual sexual content, including coercion or an intoxicated or unconscious participant;
        any depiction of a real or identifiable person; bestiality; incest; and illegal acts. Breaking these rules can lead
        to suspension or closure of your account. Report content at{" "}
        <a href="mailto:support@validatedhire.com">support@validatedhire.com</a>.
      </p>

      <h2>Moderation and records</h2>
      <p>
        We screen Mature Mode prompts and outputs automatically and review reports. We log Mature Mode opt-ins and
        attestations, and Mature Mode generation records (account id, time, prompt, model, moderation result), for 5 years,
        to respond to any claim involving minors or real people. 18 U.S.C. 2257 recordkeeping applies to depictions &quot;of
        an actual human being&quot;, so it likely does not apply to purely AI-generated characters. We report suspected child
        sexual abuse material to the National Center for Missing &amp; Exploited Children.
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