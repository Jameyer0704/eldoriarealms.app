/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import {
  ELDORIA_PRIVACY_EFFECTIVE,
  ELDORIA_SUPPORT_EMAIL,
} from "@/lib/legal/eldoria-meta"
import { LEGAL_VERSIONS } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Privacy Policy — Eldoria",
  path: "/privacy",
  description:
    "What Eldoria collects for accounts, gameplay, and billing, which providers process it, and the choices you have.",
})

export default function PrivacyPage() {
  return (
    <LegalShell
      title="Privacy Policy"
      effective={ELDORIA_PRIVACY_EFFECTIVE}
      version={LEGAL_VERSIONS.privacy}
    >
      <p>
        <strong>Provider:</strong> Jaden Meyer, a sole proprietor doing business as ValidatedHire.{" "}
        <strong>Contact:</strong>{" "}
        <a href={`mailto:${ELDORIA_SUPPORT_EMAIL}`}>{ELDORIA_SUPPORT_EMAIL}</a>.
      </p>
      <p>
        This policy explains what Eldoria collects, why, and your choices. We collect only what the Service needs to run
        your games and billing.
      </p>

      <h2>Data we collect</h2>
      <p>
        <strong>Account data:</strong> email, display name, password hash, optional date of birth, and (when you agree)
        terms acceptance time and policy version.
      </p>
      <p>
        <strong>Gameplay data:</strong> characters, sessions, story memory, and inventory you create. Guest play stores
        only a cookie and a hashed IP address, used to limit free turns and keep the service secure.
      </p>
      <p>
        <strong>Billing data:</strong> Stripe customer id, subscription status, and pack purchases. Card numbers never
        touch Eldoria servers.
      </p>
      <p>
        <strong>AI metering:</strong> model id, token counts, and estimated cost for quota enforcement and accounting.
      </p>
      <p>
        <strong>Cookies:</strong> see our <a href="/cookies">Cookie Policy</a>.
      </p>

      <h2>Subprocessors</h2>
      <p>We use the following providers to run the Service:</p>
      <table>
        <thead>
          <tr>
            <th>Provider</th>
            <th>Purpose</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>xAI</td>
            <td>PG-13 narration and story-memory updates</td>
          </tr>
          <tr>
            <td>OpenRouter</td>
            <td>Mature narration failover, summaries, and image generation routing</td>
          </tr>
          <tr>
            <td>Venice / Dolphin (via OpenRouter)</td>
            <td>Mature narration model cognitivecomputations/dolphin-mistral-24b-venice-edition</td>
          </tr>
          <tr>
            <td>Mistral Nemo, DeepSeek, Llama, Gemini (via OpenRouter)</td>
            <td>Failover narration, memory updates, and scene/portrait images</td>
          </tr>
          <tr>
            <td>Neon Postgres</td>
            <td>Database hosting</td>
          </tr>
          <tr>
            <td>Vercel</td>
            <td>Application hosting</td>
          </tr>
          <tr>
            <td>Vercel Analytics</td>
            <td>Optional analytics when you opt in</td>
          </tr>
          <tr>
            <td>Stripe</td>
            <td>Payments and subscriptions</td>
          </tr>
          <tr>
            <td>Resend</td>
            <td>Transactional email</td>
          </tr>
          <tr>
            <td>Sentry</td>
            <td>Error monitoring; Session Replay only with analytics opt-in</td>
          </tr>
        </tbody>
      </table>

      <h2>Legal bases</h2>
      <p>
        <strong>Contract:</strong> running the game and processing subscriptions.{" "}
        <strong>Legitimate interests:</strong> security, fraud prevention, and AI cost metering.{" "}
        <strong>Consent:</strong> optional analytics cookies and date of birth for Mature Mode.
      </p>

      <h2>Retention</h2>
      <p>
        Finished-session events are pruned after 30 days by our cleanup job. Account deletion removes your games and
        characters. AI audit rows are kept for accounting with <code>user_id</code> set to null. Revenue ledger rows are
        kept with <code>user_id</code> set to null after deletion.
      </p>

      <h2>Children</h2>
      <p>
        Eldoria is for players 13 and older. Guests must confirm they are 13 or older before playing. We block sign-ups
        from anyone under 13 and do not knowingly collect personal information from children under 13; if we learn we
        have, we delete it.
      </p>

      <h2>International transfers</h2>
      <p>Processors may store and process data in the United States.</p>

      <h2>Your rights</h2>
      <p>
        Access your data with <strong>Download my data</strong> on Account. Delete your account on Account. Email{" "}
        support@validatedhire.com for other requests; we aim to respond within 30 days.
      </p>

      <h2>CCPA / CPRA</h2>
      <p>
        We do not sell or share personal information as defined under California law.{" "}
        <strong>Do Not Sell or Share:</strong> we do not sell or share your personal information.
      </p>

      <h2>Contact</h2>
      <p>support@validatedhire.com</p>
    </LegalShell>
  )
}