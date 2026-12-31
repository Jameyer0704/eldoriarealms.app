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

const PLACE_LINES: { match: RegExp; narration: string; choices: string[] }[] = [
  {
    match: /(?:^|\n)Salt Market ·|at Salt Market/i,
    narration: "Canvas awnings snap over the Salt Market. Spice, tar, and warm bread hang in the evening air.",
    choices: ["Browse Pell's stall", "Ask who watches the square", "Check your satchel"],
  },
  {
    match: /(?:^|\n)Lantern & Lark ·|at (?:the )?Lantern & Lark/i,
    narration: "The Lantern & Lark is loud with cups and low talk. A hearth throws gold across the wet floorboards.",
    choices: ["Take a seat by the hearth", "Ask the room for news", "Check your satchel"],
  },
  {
    match: /(?:^|\n)Salt Archive ·|at (?:the )?Salt Archive/i,
    narration: "The Salt Archive smells of brine and old paper. Lamps burn low between the stacks.",
    choices: ["Search the tide ledgers", "Ask the clerk about the cut names", "Check your satchel"],
  },
  {
    match: /(?:^|\n)Maren Manor ·|at Maren Manor/i,
    narration: "Maren Manor keeps its shutters half-drawn. The hall is quiet enough to hear the river.",
    choices: ["Study the family portraits", "Ask who called this meeting", "Check your satchel"],
  },
  {
    match: /(?:^|\n)Tide Observatory ·|at (?:the )?Tide Observatory/i,
    narration: "The Tide Observatory opens onto a cold wind. Brass instruments tick beside the dark glass.",
    choices: ["Check the lens for a trick", "Read the tide slate", "Check your satchel"],
  },
  {
    match: /(?:^|\n)(?:Rivervale|Lantern Bridge) ·|at (?:Rivervale|Lantern Bridge)/i,
    narration: "Lantern Bridge carries the river wind into Rivervale. Wet boards shine under the lamps.",
    choices: ["Cross toward the far bank", "Ask who keeps the bridge", "Check your satchel"],
  },
]

function harnessCopy(messages: { role: string; content: unknown }[] | undefined) {
  const blob = (messages ?? [])
    .map((row) => (typeof row.content === "string" ? row.content : JSON.stringify(row.content ?? "")))
    .join("\n")
  const locationSection = blob.split("## LOCATION")[1]?.split(/\n## /)[0] ?? ""
  const exploreSection = blob.split("## EXPLORE")[1]?.split(/\n## /)[0] ?? ""
  const current = `${locationSection}\n${exploreSection}`
  const place = PLACE_LINES.find((row) => row.match.test(current))
  return {
    narration: place?.narration ?? HARNESS_NARRATION,
    choices: place?.choices ?? HARNESS_CHOICES,
  }
}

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
  const copy = harnessCopy(body.messages)
  const text = copy.narration
  const choices = "\n[CHOICES]\n" + copy.choices.join("\n")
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
      let body: { stream?: boolean; messages?: { role: string; content: unknown }[] } = {}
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
