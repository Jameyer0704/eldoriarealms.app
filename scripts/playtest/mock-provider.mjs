/**
 * Playtest-only LLM mock. Loaded with NODE_OPTIONS=--import before `next dev`.
 *
 * The app already ships an env-gated offline narrator (`ELDORIA_DEV_HARNESS=1`),
 * but live `next dev` still reached OpenRouter (401 Missing Authentication
 * header). This preload answers provider hosts in-process so playtests never
 * call OpenAI, xAI, Anthropic, or OpenRouter.
 *
 * Never enable this in production. The playtest runner unsets real API keys.
 */
const PROVIDER_HOSTS = new Set([
  "openrouter.ai",
  "api.x.ai",
  "api.openai.com",
  "api.anthropic.com",
])

export const PLAYTEST_NARRATION =
  "Lantern light spills across the wet quay stones. A gull cries over the harbor, and the tide bell rings once."
export const PLAYTEST_CHOICES = [
  "Look around the quay",
  "Walk toward the lantern",
  "Check your satchel",
]

function chunk(content, finish) {
  return (
    "data: " +
    JSON.stringify({
      id: "playtest-mock",
      object: "chat.completion.chunk",
      created: 1,
      model: "playtest-offline",
      choices: [{ index: 0, delta: { content }, finish_reason: finish }],
    }) +
    "\n\n"
  )
}

const MOCK_PNG =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=="

function wantsImage(url, body) {
  if (url.pathname.includes("/images/")) return true
  const modalities = body?.modalities
  return Array.isArray(modalities) && modalities.includes("image")
}

function mockImage(url) {
  if (url.pathname.includes("/images/")) {
    return Response.json({ data: [{ b64_json: MOCK_PNG.split(",")[1], url: MOCK_PNG }] })
  }
  return Response.json({
    id: "playtest-mock-image",
    model: "playtest-offline",
    object: "chat.completion",
    created: 1,
    choices: [
      {
        index: 0,
        message: {
          role: "assistant",
          content: MOCK_PNG,
          images: [{ image_url: { url: MOCK_PNG } }],
        },
        finish_reason: "stop",
      },
    ],
  })
}

function mockNarration(body) {
  const text = PLAYTEST_NARRATION
  const choices = "\n[CHOICES]\n" + PLAYTEST_CHOICES.join("\n")
  if (!body?.stream) {
    return Response.json({
      id: "playtest-mock",
      model: "playtest-offline",
      object: "chat.completion",
      created: 1,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: text + choices },
          finish_reason: "stop",
        },
      ],
      usage: { prompt_tokens: 0, completion_tokens: 0, total_tokens: 0 },
    })
  }
  const payload = chunk(text, null) + chunk(choices, null) + chunk("", "stop") + "data: [DONE]\n\n"
  return new Response(payload, { headers: { "content-type": "text/event-stream" } })
}

function hostnameOf(input) {
  const href = typeof input === "string" ? input : input instanceof URL ? input.href : input?.url
  try {
    return new URL(href)
  } catch {
    return null
  }
}

async function readBody(input, init) {
  try {
    const raw = init?.body ?? (input instanceof Request ? await input.clone().text() : undefined)
    return typeof raw === "string" ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

function install() {
  if (process.env.ELDORIA_PLAYTEST_MOCK !== "1") return
  const g = globalThis
  if (g.__eldoriaPlaytestMock) return
  g.__eldoriaPlaytestMock = true

  process.env.OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY || "playtest-offline-placeholder"
  process.env.FORCE_OPENROUTER = "1"
  for (const key of ["XAI_API_KEY", "OPENAI_API_KEY", "ANTHROPIC_API_KEY", "integration_XAI_API_KEY"]) {
    delete process.env[key]
  }

  const real = globalThis.fetch
  globalThis.fetch = async (input, init) => {
    const url = hostnameOf(input)
    if (!url) return real(input, init)
    if (url.hostname === "localhost" || url.hostname === "127.0.0.1" || url.hostname === "::1") {
      return real(input, init)
    }
    if (PROVIDER_HOSTS.has(url.hostname)) {
      if (url.hostname === "api.openai.com") {
        console.error("[playtest] blocked OpenAI API call; serving mock narration")
      }
      const body = await readBody(input, init)
      if (wantsImage(url, body)) return mockImage(url)
      return mockNarration(body)
    }
    return new Response(null, { status: 503, statusText: "playtest blocks outbound requests" })
  }
}

install()
