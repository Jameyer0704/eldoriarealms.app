/**
 * LEGAL DRAFT — counsel must review before public launch.
 * Counsel must register a designated agent with the U.S. Copyright Office before launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "DMCA — Eldoria",
  path: "/dmca",
  description:
    "How to send Eldoria a copyright notice, what that notice must include, and where to reach the designated agent.",
})

export default function DmcaPage() {
  return (
    <LegalShell title="DMCA Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <p>
        Eldoria respects copyright. If you believe material on the Service infringes your copyright, send a notice to our
        designated agent.
      </p>

      <h2>Designated agent</h2>
      <p>support@validatedhire.com</p>

      <h2>Notice requirements</h2>
      <p>Your notice should include:</p>
      <p>
        <strong>·</strong> Your physical or electronic signature.
        <br />
        <strong>·</strong> Identification of the copyrighted work claimed to have been infringed.
        <br />
        <strong>·</strong> Identification of the material and information reasonably sufficient to locate it (URL).
        <br />
        <strong>·</strong> Your contact information.
        <br />
        <strong>·</strong> A statement that you have a good-faith belief the use is not authorized.
        <br />
        <strong>·</strong> A statement, under penalty of perjury, that the information is accurate and you are authorized
        to act on behalf of the owner.
      </p>

      <h2>Our response</h2>
      <p>
        We may remove or disable access to material identified in a complete notice. We may terminate repeat infringers.
      </p>

      <h2>Counter-notice</h2>
      <p>
        If you believe material was removed by mistake, you may send a counter-notice to the same mailbox with the
        information required under the DMCA.
      </p>
    </LegalShell>
  )
}