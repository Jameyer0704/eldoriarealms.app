/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Acceptable Use — Eldoria",
  path: "/acceptable-use",
  description:
    "What you may not do on Eldoria, including scraping, evading quotas, illegal content, and harming other players.",
})

export default function AcceptableUsePage() {
  return (
    <LegalShell title="Acceptable Use Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <p>You agree not to misuse Eldoria or harm other players, our providers, or the Service.</p>

      <h2>Prohibited behavior</h2>
      <p>
        <strong>·</strong> Scraping, automating, or bulk-calling AI routes.
        <br />
        <strong>·</strong> Evading quotas, rate limits, or billing.
        <br />
        <strong>·</strong> Bypassing the age gate or mature-content controls.
        <br />
        <strong>·</strong> Uploading or prompting illegal content.
        <br />
        <strong>·</strong> Sexual content involving anyone under 18.
        <br />
        <strong>·</strong> Content targeting real, identifiable people.
      </p>

      <p>
        Content rules are detailed in our <a href="/content-policy">Content Policy</a>.
      </p>

      <h2>Enforcement</h2>
      <p>We may suspend or terminate accounts that violate this policy.</p>

      <h2>Contact</h2>
      <p>support@validatedhire.com</p>
    </LegalShell>
  )
}