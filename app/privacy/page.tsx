import { LegalShell } from "@/components/legal/legal-shell"

export const metadata = { title: "Privacy Policy — Eldoria" }

export default function PrivacyPage() {
  return (
    <LegalShell title="Privacy Policy" updated="June 2026">
      <p>
        This policy explains what data Eldoria collects, why, and your choices. We aim to collect
        only what the Service needs to function.
      </p>

      <h2>Data we collect</h2>
      <p>
        <strong>Account data:</strong> email, display name, hashed password, and (if you enable
        Mature Mode) your attested date of birth. <strong>Gameplay data:</strong> characters,
        sessions, events, and inventory you create. <strong>Billing data:</strong> subscription
        status and customer id; card details are handled entirely by our payment processor and never
        touch our servers. <strong>Usage data:</strong> AI-call metering (counts and token totals)
        for quota enforcement and cost control.
      </p>

      <h2>How we use it</h2>
      <p>
        To run your games, enforce subscription quotas, process payments, send transactional email
        (verification, password reset, payment notices), and keep the Service secure.
      </p>

      <h2>AI processing</h2>
      <p>
        Your in-game actions and character context are sent to our AI provider (xAI) to generate
        narration. Do not include real personal or sensitive information in your actions.
      </p>

      <h2>Sharing</h2>
      <p>
        We share data only with processors that run the Service (hosting, database, payments, email,
        AI) under their respective terms. We do not sell your personal data.
      </p>

      <h2>Retention</h2>
      <p>
        Game events on finished sessions are pruned after 30 days. Deleting your account erases your
        games, characters, and inventory; anonymized AI usage counts are retained for accounting.
      </p>

      <h2>Your rights</h2>
      <p>
        You can change your email, reset your password, and delete your account from the Account
        page. For other data requests, contact privacy@eldoria.app.
      </p>

      <h2>Cookies</h2>
      <p>
        We use first-party cookies for authentication (session and guest identity). No third-party
        advertising cookies are used.
      </p>

      <h2>Contact</h2>
      <p>privacy@eldoria.app</p>
    </LegalShell>
  )
}
