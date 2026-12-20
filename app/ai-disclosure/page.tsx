/**
 * LEGAL DRAFT — counsel must review before public launch.
 * This comment must never be rendered. Do not add a review banner to the page.
 */
import { LegalShell } from "@/components/legal/legal-shell"
import { LEGAL_EFFECTIVE_DATE } from "@/lib/legal/versions"
import { publicPageMetadata } from "@/lib/seo/public-routes"

export const metadata = publicPageMetadata({
  title: "AI Disclosure — Eldoria",
  path: "/ai-disclosure",
  description:
    "Eldoria writes narration and paints scenes with AI. There is no human dungeon master, and the output can be wrong.",
})

export default function AiDisclosurePage() {
  return (
    <LegalShell title="AI Disclosure" effective={LEGAL_EFFECTIVE_DATE}>
      <p>
        Eldoria generates story narration, scene images, and character portraits using artificial intelligence. There is
        no human dungeon master. Output can be wrong, inconsistent, or unexpected.
      </p>

      <h2>Text narration</h2>
      <p>
        <strong>PG-13 (Standard Mode)</strong> narration is sent to xAI.
        <br />
        <strong>Mature Mode</strong> narration is sent to OpenRouter, including the Venice/Dolphin model
        (cognitivecomputations/dolphin-mistral-24b-venice-edition) with Mistral Nemo as failover.
      </p>

      <h2>Story memory</h2>
      <p>Story-memory updates go to xAI or, on failover, OpenRouter (Llama).</p>

      <h2>Images</h2>
      <p>Scene and portrait images are generated via OpenRouter (Google Gemini image model).</p>

      <h2>Voice</h2>
      <p>
        Voice playback uses your device&apos;s built-in speech synthesizer. Eldoria does not send narration to a paid
        third-party TTS vendor.
      </p>

      <h2>Your prompts</h2>
      <p>Do not include passwords, secrets, or sensitive personal data in actions you send to the AI.</p>

      <p>
        See our <a href="/privacy">Privacy Policy</a> and <a href="/content-policy">Content Policy</a>.
      </p>
    </LegalShell>
  )
}