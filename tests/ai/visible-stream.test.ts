import { describe, expect, it } from "vitest"
import { countNarrations, createVisibleNarrationFilter } from "@/lib/ai/visible-stream"
import { readDmStream } from "@/lib/ai/read-dm-stream"

function sseResponse(chunks: string[]) {
  const stream = new ReadableStream({
    start(controller) {
      for (const chunk of chunks) controller.enqueue(new TextEncoder().encode(chunk))
      controller.close()
    },
  })
  return new Response(stream, { status: 200 })
}

describe("visible narration filter", () => {
  it("streams prose and drops a mechanical tag once it closes", () => {
    const filter = createVisibleNarrationFilter()
    expect(filter.push("The door opens. [DAM")).toBe("The door opens. ")
    expect(filter.push("AGE: 4] You bleed.")).toBe(" You bleed.")
    expect(filter.flush()).toBe("")
  })

  it("keeps choices off the live prose line across every split of the marker", () => {
    const raw = "A winter bell.\n[choices]\nOne\nTwo\nThree"
    for (let i = 0; i <= raw.length; i++) {
      const filter = createVisibleNarrationFilter()
      expect(filter.push(raw.slice(0, i)) + filter.push(raw.slice(i)) + filter.flush())
        .toBe("A winter bell.\n")
    }
  })

  it("keeps square brackets that are not engine tags", () => {
    const filter = createVisibleNarrationFilter()
    expect(filter.push("She whispers [quietly] and waits.")).toBe("She whispers [quietly] and waits.")
  })
})

describe("readDmStream", () => {
  it("resolves on done and does not stay open after the narration", async () => {
    const seen: string[] = []
    await readDmStream(
      sseResponse([
        'data: {"type":"delta","text":"The innkeeper nods."}\n\n',
        'data: {"type":"done"}\n\n',
      ]),
      (text) => seen.push(text),
    )
    expect(seen).toEqual(["The innkeeper nods."])
  })

  it("tells the caller the narration is done before the body closes", async () => {
    let release: () => void = () => {}
    const gate = new Promise<void>((resolve) => {
      release = resolve
    })
    let ready = false
    const stream = new ReadableStream({
      async start(controller) {
        const encoder = new TextEncoder()
        controller.enqueue(encoder.encode('data: {"type":"delta","text":"The innkeeper nods."}\n\n'))
        controller.enqueue(encoder.encode('data: {"type":"done"}\n\n'))
        await gate
        controller.close()
      },
    })
    const pending = readDmStream(new Response(stream, { status: 200 }), () => {}, () => {
      ready = true
      release()
    })
    await pending
    expect(ready).toBe(true)
  })

  it("rejects when the server reports an error so the input can unlock", async () => {
    await expect(
      readDmStream(sseResponse(['data: {"type":"error","code":"DM_UNAVAILABLE"}\n\n']), () => {}),
    ).rejects.toThrow("DM_UNAVAILABLE")
  })

  it.each(["", 'data: {"type":"delta","text":"An unfinished line"}\n\n'])(
    "requires explicit server confirmation even on clean EOF (%s)",
    async (chunk) => {
      await expect(readDmStream(sseResponse([chunk]), () => {})).rejects.toThrow("TURN_UNCONFIRMED")
    },
  )

  it("handles split CRLF blocks and preserves server errors after readiness", async () => {
    const seen: string[] = []
    await expect(readDmStream(sseResponse([
      'data: {"type":"delta","text":"The ferry"}\r',
      '\n\r\ndata: {"type":"done"}\r\n\r\n',
      'data: {"type":"error","code":"SAVE_FAILED"}\r\n\r\n',
    ]), (line) => seen.push(line))).rejects.toThrow("SAVE_FAILED")
    expect(seen).toEqual(["The ferry"])
  })

  it("clears visible text when the server sends reset before a quality retry", async () => {
    const seen: string[] = []
    await readDmStream(
      sseResponse([
        'data: {"type":"delta","text":"Orren grips the rail, his knuckles white where"}\n\n',
        'data: {"type":"reset"}\n\n',
        'data: {"type":"delta","text":"Orren grips the rail and waits."}\n\n',
        'data: {"type":"done"}\n\n',
      ]),
      (text) => seen.push(text),
    )
    expect(seen).toEqual([
      "Orren grips the rail, his knuckles white where",
      "",
      "Orren grips the rail and waits.",
    ])
  })

  it("forwards authoritative roll payloads before narration deltas", async () => {
    const rolls: unknown[] = []
    await readDmStream(
      sseResponse([
        'data: {"type":"roll","roll":{"dice":"d20","results":[17],"modifier":2,"total":19}}\n\n',
        'data: {"type":"delta","text":"You slip past."}\n\n',
        'data: {"type":"done"}\n\n',
      ]),
      () => {},
      undefined,
      (roll) => rolls.push(roll),
    )
    expect(rolls).toEqual([{ dice: "d20", results: [17], modifier: 2, total: 19 }])
  })
})

describe("countNarrations", () => {
  it("counts only narration events, which is how the turn lock knows the reply landed", () => {
    expect(
      countNarrations([
        { event_type: "narration" },
        { event_type: "player_action" },
        { event_type: "narration" },
      ]),
    ).toBe(2)
  })
})
