/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "Cookie Policy — Eldoria",
  path: "/cookies",
  description:
    "Cookies Eldoria uses to keep you signed in, and how to turn optional analytics on or off.",
})

export default function CookiesPage() {
  return (
    <LegalShell title="Cookie Policy" effective={LEGAL_EFFECTIVE_DATE}>
      <p>
        Eldoria uses cookies and similar storage to keep you signed in and, only if you allow it, to measure usage. You
        can change analytics choices anytime with <strong>Cookie Preferences</strong> in the site footer.
      </p>

      <h2>Essential (always on)</h2>
      <p>
        <strong>Better Auth session cookie</strong> — keeps you logged in.
        <br />
        <strong>eldoria_user_id</strong> and <strong>eldoria_user_name</strong> — guest identity cookies.
        <br />
        <strong>eldoria_guest_accept</strong> — essential cookie that records guest Terms acceptance before play.
        <br />
        <strong>eldoria_cookie_prefs</strong> — stores your analytics choice.
        <br />
        <strong>eldoria_onboarding_complete</strong> in localStorage — remembers tutorial completion.
        <br />
        <strong>eld_ref</strong> — first-party, HttpOnly, 60 days, remembers the affiliate link that was clicked. Not an
        advertising cookie.
        <br />
        <strong>eld_play_invite</strong> — first-party, HttpOnly, 14 days, remembers a friend&apos;s invite link so you
        can both receive bonus turns. Not an advertising cookie.
        <br />
        <strong>Sentry error events</strong> — diagnostic reports for crashes (not Session Replay unless you opt into
        analytics).
      </p>

      <p>Guest play does not load analytics or advertising cookies.</p>

      <h2>Optional (off until you opt in)</h2>
      <p>
        <strong>Vercel Analytics</strong> — anonymous page metrics.
        <br />
        <strong>Sentry Replay</strong> — session replay for debugging when analytics are allowed.
      </p>

      <h2>Advertising</h2>
      <p>We do not use advertising cookies.</p>

      <h2>Global Privacy Control</h2>
      <p>
        When your browser sends Global Privacy Control, we treat that as a rejection of analytics cookies even if you
        previously accepted them.
      </p>

      <h2>Contact</h2>
      <p>support@validatedhire.com</p>
    </LegalShell>
  )
}