/**
 * Offline PG-13 narrator for the dev-only local play harness.
 * Answers AI provider calls in-process so turns work with no API keys and no
 * paid calls. Any other outbound request is refused. Installed only when
 * isDevHarnessEnabled() is true.
 */
import { isDevHarnessEnabled } from "./gate"

const PROVIDER_HOSTS = ["openrouter.ai", "api.x.ai", "api.openai.com", "api.anthropic.com"]

export const HARNESS_NARRATION =
  "Lantern light spills across the wet quay stones. A gull cries over the harbor, and the tide bell rings once."
export const HARNESS_CHOICES = ["Look around the quay", "Walk toward the lantern", "Check your satchel"]

function chunk(content: string, finish: string | null) {
  return (
    "data: " +
    JSON.stringify({
      id: "dev-harness",
      object: "chat.completion.chunk",
      created: 1,
      model: "dev-harness-offline",
      choices: [{ index: 0, delta: { content }, finish_reason: finish }],
    }) +
    "\n\n"
  )
}

export function offlineNarratorResponse(body: { stream?: boolean; messages?: { role: string; content: unknown }[] }): Response {
  const text = HARNESS_NARRATION
  const choices = "\n[CHOICES]\n" + HARNESS_CHOICES.join("\n")
  if (!body.stream) {
    return Response.json({
      id: "dev-harness",
      model: "dev-harness-offline",
      object: "chat.completion",
      created: 1,
      choices: [{ index: 0, message: { role: "assistant", content: text + choices }, finish_reason: "stop" }],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    })
  }
  const payload = chunk(text, null) + chunk(choices, null) + chunk("", "stop") + "data: [DONE]\n\n"
  return new Response(payload, { headers: { "content-type": "text/event-stream" } })
}

type FetchLike = typeof globalThis.fetch
type HarnessFetch = FetchLike & { __eldoriaHarnessFetch?: boolean }

function harnessFetchInstalled(fetchFn: FetchLike): boolean {
  return Boolean((fetchFn as HarnessFetch).__eldoriaHarnessFetch)
}

export function installOfflineNarrator(): void {
  if (!isDevHarnessEnabled()) return
  // The harness never uses real AI credentials. Use an inert local placeholder
  // so the narrator is configured even when no provider key exists.
  process.env.OPENROUTER_API_KEY = "dev-harness-offline-placeholder"
  process.env.FORCE_OPENROUTER = "1"
  for (const key of ["XAI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY"]) {
    delete process.env[key]
  }
  // Next dev HMR calls resetFetch(), which restores the pre-harness fetch.
  // Reinstall whenever the current fetch is no longer the harness wrapper.
  if (harnessFetchInstalled(globalThis.fetch)) return
  const real: FetchLike = globalThis.fetch
  const wrapped: HarnessFetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
    const href = typeof input === "string" ? input : input instanceof URL ? input.href : input.url
    let url: URL
    try {
      url = new URL(href)
    } catch {
      return real(input as RequestInfo, init)
    }
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1") {
      return real(input as RequestInfo, init)
    }
    if (PROVIDER_HOSTS.includes(url.hostname)) {
      let body: { stream?: boolean } = {}
      try {
        const raw = init?.body ?? (input instanceof Request ? await input.clone().text() : undefined)
        body = typeof raw === "string" ? JSON.parse(raw) : {}
      } catch {
        body = {}
      }
      return offlineNarratorResponse(body)
    }
    return new Response(null, { status: 503, statusText: "dev harness blocks outbound requests" })
  }) as HarnessFetch
  wrapped.__eldoriaHarnessFetch = true
  globalThis.fetch = wrapped
}
