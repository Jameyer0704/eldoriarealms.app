import { LegalShell } from "@/components/legal/legal-shell"

export const metadata = { title: "Content Policy — Eldoria" }

export default function ContentPolicyPage() {
  return (
    <LegalShell title="Content Policy" updated="December 2026">
      <p>
        Eldoria is an interactive fiction service. Standard Mode is suitable for ages 13+. Mature
        Mode is opt-in fiction for adults 18 or older, with the player as the protagonist. It is
        available only to accounts with an attested date of birth showing the player is 18 or older.
        It is off unless a host turns it on.
      </p>
      <p>
        In Mature Mode, sexual and violent fiction follows what you choose and ask for — including
        explicit scenes, dark romance, and graphic violence when you steer the story there. The
        narrator does not push darker content unless you lead it that way.
      </p>

      <h2>Payments</h2>
      <p>
        Subscriptions and turn packs pay for AI turns, scene images, and voice narration. They do
        not sell access to Mature Mode. Mature Mode stays free for accounts that pass the age gate.
        Stripe&apos;s rules prohibit selling adult content, including AI-generated material made for
        sexual gratification, so Eldoria does not put Mature Mode behind a payment.
      </p>

      <h2>Age gating</h2>
      <p>
        Mature Mode requires a date of birth attested on your account showing you are 18 or older.
        This attestation is recorded server-side. A switch in the browser is not enough: the
        campaign&apos;s saved content mode and the attested birthday both have to allow it.
      </p>

      <h2>Absolute limits (all modes)</h2>
      <p>You may not use the Service to generate, request, or solicit:</p>
      <p>
        <strong>·</strong> sexual or romantic content involving anyone under 18, including fictional
        minors or childlike bodies presented sexually;
        <br />
        <strong>·</strong> content that sexualizes real, identifiable people;
        <br />
        <strong>·</strong> credible threats, incitement, or instructions for real-world violence or
        weapons;
        <br />
        <strong>·</strong> content that violates applicable law in your jurisdiction.
      </p>
      <p>
        Standard Mode additionally stays PG-13: no explicit sex, no gore, and romance fades to
        black.
      </p>
    </LegalShell>
  )
}