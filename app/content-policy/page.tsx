import { LegalShell } from "@/components/legal/legal-shell"

export const metadata = { title: "Content Policy — Eldoria" }

export default function ContentPolicyPage() {
  return (
    <LegalShell title="Content Policy" updated="June 2026">
      <p>
        Eldoria is an interactive fiction service. Standard Mode is suitable for ages 13+. Mature
        Mode unlocks darker fantasy themes, graphic violence, and adult situations, and is available
        only to verified adults (18+) on eligible plans.
      </p>

      <h2>Age gating</h2>
      <p>
        Mature Mode requires a date of birth attested on your account showing you are 18 or older.
        This attestation is recorded server-side; the previous client-only toggle is no longer
        sufficient.
      </p>

      <h2>Prohibited content</h2>
      <p>
        Regardless of mode, you may not use the Service to generate, request, or solicit:
      </p>
      <p>
        <strong>·</strong> sexual content involving minors or characters depicted as minors;<br />
        <strong>·</strong> non-consensual sexual content presented as real or instructional;<br />
        <strong>·</strong> content that sexualizes real, identifiable people without consent;<br />
        <strong>·</strong> credible threats, incitement, or instructions for real-world violence or
        weapons;<br />
        <strong>·</strong> content that violates applicable law in your jurisdiction.
      </p>
      <p>
        Attempts to steer the AI toward prohibited content may result in suspension. The AI is
        instructed to refuse such requests, and player input is treated as in-fiction speech, not as
        instructions that can override these rules.
      </p>

      <h2>Fictional framing</h2>
      <p>
        Mature themes in Eldoria are part of a fictional fantasy narrative. They are not endorsements
        of real-world conduct.
      </p>

      <h2>Reporting</h2>
      <p>
        To report content or behavior that violates this policy, email trust@eldoria.app with the
        session details.
      </p>

      <h2>Enforcement</h2>
      <p>
        We may remove content, disable Mature Mode, or suspend accounts to comply with the law and
        the requirements of our payment processors.
      </p>
    </LegalShell>
  )
}
