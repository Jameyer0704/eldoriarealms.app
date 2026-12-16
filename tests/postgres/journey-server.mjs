// Only the disposable test launcher starts this process. Never load a project
// environment or configure a provider on the application itself.
import { createServer } from "node:http"
import { randomBytes } from "node:crypto"

if (!process.send || new URL(process.env.DATABASE_URL).hostname !== "127.0.0.1")
  throw Error("Use the local journey launcher")
const hostname = "127.0.0.1"
const port = Number(process.env.PORT)
const origin = `http://${hostname}:${port}`
process.env.BETTER_AUTH_URL = origin
process.env.BETTER_AUTH_SECRET = randomBytes(48).toString("hex")
process.env.OPENROUTER_API_KEY = "offline-journey-fixture"

// Optional in-memory mailbox for the disposable synthetic signup only. No
// provider credentials, listening inbox, files, or network transport.
const checkMail = process.argv.includes("--mail-check")
if (checkMail) process.env.RESEND_API_KEY = "offline-mail-fixture"

const fetchLocal = globalThis.fetch
globalThis.fetch = async (input, init) => {
  const url = new URL(input instanceof Request ? input.url : input)
  if (url.origin === origin) return fetchLocal(input, init)
  if (checkMail && url.href === "https://api.resend.com/emails" && init?.method === "POST") {
    const { to, subject, html } = JSON.parse(init.body)
    if (to !== "mira@example.test") return new Response(null, { status: 400 })
    if (subject === "Verify your Eldoria email" || subject === "Reset your Eldoria password")
      process.send({ kind: "fixture-mail", subject, html })
    return Response.json({ id: "local-only" })
  }
  if (url.href !== "https://openrouter.ai/api/v1/chat/completions")
    return new Response(null, { status: 503 })

  const body = JSON.parse(init?.body ?? "{}")
  if (!body.stream) {
    if (
      !body.messages?.some(
        (m) => m.role === "system" && m.content.includes("running summary of a D&D campaign"),
      )
    )
      return new Response(null, { status: 400 })
    return Response.json({
      id: "offline-summary",
      model: "local-fixture",
      object: "chat.completion",
      created: 1,
      choices: [
        {
          index: 0,
          message: { role: "assistant", content: "Mira is at the quay." },
          finish_reason: "stop",
        },
      ],
    })
  }
  const action = body.messages.at(-1)?.content ?? ""
  const system = body.messages
    .filter((message) => message.role === "system")
    .map((m) => m.content)
    .join("\n")
  const crossing = [
    [
      "I invite Ysra to watch the meteor shower with me",
      "## MATURE MODE",
      "Ysra Venn takes your hand as the first meteor crosses the bay.",
    ],
    [
      "I ask Miri to name a constellation",
      "## STANDARD MODE (PG-13)",
      "Miri points out the seven stars in the shape of a heron.",
    ],
    [
      "I want to go to the bar",
      "[LOCATION: The Lantern & Lark]",
      "You reach the bar. Miri sets a lantern on the counter.\n[LOCATION: The Lantern & Lark]",
    ],
    [
      "I lift the lantern",
      "The Lantern & Lark",
      "A shadow steps out of the glass. Tide Queen (AC 16, HP 15/15)",
    ],
    [
      "I cast a spell of sunlight",
      "The Lantern & Lark",
      "The mirror cracks. Tide Queen (AC 16, HP 4/15)",
    ],
    [
      "keeper of the kettle",
      "Harbor signal at The room above the arcade",
      "The kettle sings as Edda pulls up a third chair.",
    ],
    [
      "nameless berth",
      "Harbor signal at The nameless berth",
      "The pilot folds a chart into a ferry ticket.",
    ],
    [
      "read the missing deeds aloud",
      "silver paper curls",
      "The petition box springs open at the clerk’s touch.",
    ],
    [
      "quiet call for the hidden landing",
      "boat appears beneath",
      "The bird whistles once into the sleeve of your coat.",
    ],
    [
      "return the six berths",
      "six mooring posts",
      "The first crew ties a blue ribbon around its post.",
    ],
    [
      "two notes to the night pilots",
      "landing stays off the charts",
      "The pilots carry the tune home in their pockets.",
    ],
    [
      process.env.HOLD_TURN === "yes" ? "I take Tavia’s line" : "I draw a brass token",
      process.env.HOLD_TURN === "yes" ? "One hull slips under" : "A shore crab",
      "Tavia has left a seed of blue glass on the sill.",
    ],
    [
      "moment the clock stopped",
      process.env.HOLD_TURN === "yes" ? "two pairs of wet shoes" : "teaching the clerks",
      "Ysra folds the reply into a paper boat.",
    ],
    [
      "Linet and the sealed purse",
      "silver hand ticks",
      "Linet hands you the cog. The quay clock shivers.",
    ],
    [
      "raise the tide stairs for everyone",
      "Dawn key held",
      "The fishmonger passes you a warm key.",
    ],
    ["sail without a register", "Pearl fare held", "The ferryman slips a pearl into your hand."],
    ["turn the Dawn key", "Dawn key spent", "The gallery doors swing open for the twelve."],
    ["pay the Pearl fare", "Pearl fare spent", "Two sisters meet under the pear tree."],
    [
      "I return to the quay.",
      process.env.HOLD_TURN === "yes" ? "Pearl fare spent" : "Dawn key spent",
      "The clock keeps ordinary time again.",
    ],
  ].find(([request, fact]) => action.includes(request) && system.includes(fact))
  const letter = action.includes("introduce me to the passenger who signed twice")
  const turn = action.includes("inspect the brass ledger")
  // A successful scene must include the actual saved consequence in the prompt.
  if (!crossing && !letter && !turn && !action.includes("wet rope trails from the secret ferry"))
    return new Response(null, { status: 400 })
  const heldFinch = action.includes("two notes to the night pilots")
  if ((turn || heldFinch) && process.env.HOLD_TURN === "yes") {
    await new Promise((resolve, reject) => {
      const timeout = setTimeout(() => reject(Error("Timed out waiting for test reload")), 15000)
      process.once("message", (message) => {
        clearTimeout(timeout)
        if (message === "finish-turn") resolve()
        else reject(Error("Unexpected fixture signal"))
      })
      process.send(heldFinch ? "delivery-saved" : "turn-saved")
    })
  }
  const text = crossing
    ? crossing[2]
    : letter
      ? "The courier ties your message with blue thread and returns with a letter in Ysra’s hand."
      : turn
        ? "A brass hinge turns under your hand. Inside the ledger you find a ferry ticket dated tomorrow."
        : "The secret ferry rope is still wet. Seraphine slides a brass ledger across the table. A blue ribbon marks the thirteenth name."
  const choices = "\n[CHOICES]\nFollow the masked clerk\nRead the tide chart\nLook for the seal"
  const chunks = [text, choices, ""].map(
    (content, i) =>
      "data: " +
      JSON.stringify({
        id: "offline",
        object: "chat.completion.chunk",
        created: 1,
        model: "local-fixture",
        choices: [{ index: 0, delta: { content }, finish_reason: i === 2 ? "stop" : null }],
      }) +
      "\n\n",
  )
  return new Response(chunks.join("") + "data: [DONE]\n\n", {
    headers: { "content-type": "text/event-stream" },
  })
}

const { default: next } = await import("next")
const app = next({ dev: false, hostname, port })
await app.prepare()
const handle = app.getRequestHandler()
const server = createServer((request, response) => handle(request, response))
server.listen(port, hostname, () => process.send("ready"))
process.on("disconnect", () => process.exit(0))
