import { describe, expect, it } from "vitest"
import {
  ACTION_MAX_CHARS,
  BROADCAST_MAX_BYTES,
  DM_STREAM_MAX_BYTES,
  parseBroadcastFields,
  parseDmStreamFields,
  readBoundedJson,
} from "@/lib/security/request-body"

function post(body: BodyInit | null, headers?: HeadersInit): Request {
  return new Request("https://eldoria.app/api/dm/stream", {
    method: "POST",
    body,
    headers,
  })
}

describe("bounded json", () => {
  it("rejects a declared length above the cap without reading a huge body", async () => {
    const req = post(null, { "content-length": String(DM_STREAM_MAX_BYTES + 1) })
    const result = await readBoundedJson(req, DM_STREAM_MAX_BYTES)
    expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" })
  })

  it("stops reading a stream once the cap is passed", async () => {
    const stream = new ReadableStream({
      start(controller) {
        controller.enqueue(new Uint8Array(BROADCAST_MAX_BYTES + 8))
        controller.close()
      },
    })
    const req = new Request("https://eldoria.app/api/game/x/broadcast", {
      method: "POST",
      body: stream,
      duplex: "half",
    } as RequestInit & { duplex: "half" })
    const result = await readBoundedJson(req, BROADCAST_MAX_BYTES)
    expect(result).toEqual({ ok: false, status: 413, error: "Payload too large" })
  })

  it("returns 400 for empty, broken, and non-object JSON", async () => {
    expect(await readBoundedJson(post(""), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("{"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("[]"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
    expect(await readBoundedJson(post("null"), DM_STREAM_MAX_BYTES)).toMatchObject({ ok: false, status: 400 })
  })

  it("parses an object under the cap", async () => {
    const result = await readBoundedJson(post(JSON.stringify({ sessionId: "abc" })), DM_STREAM_MAX_BYTES)
    expect(result).toEqual({ ok: true, value: { sessionId: "abc" } })
  })
})

describe("dm stream fields", () => {
  it("keeps a normal turn and rejects oversized or mistyped fields", () => {
    expect(parseDmStreamFields({})).toEqual({ ok: false, status: 400, error: "Missing session" })
    expect(parseDmStreamFields({ sessionId: "" })).toEqual({ ok: false, status: 400, error: "Missing session" })
    expect(parseDmStreamFields({ sessionId: "s", action: "look", approach: "bold", roll: false, opening: false })).toEqual({
      ok: true,
      body: { sessionId: "s", action: "look", approach: "bold", roll: false, opening: false },
    })
    expect(parseDmStreamFields({ sessionId: "s", action: "x".repeat(ACTION_MAX_CHARS + 1) })).toMatchObject({
      ok: false,
      status: 400,
      error: "Invalid request",
    })
    expect(parseDmStreamFields({ sessionId: "s", approach: "n".repeat(33) })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s", roll: "yes" })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s", opening: 1 })).toMatchObject({ status: 400 })
    expect(parseDmStreamFields({ sessionId: "s".repeat(81) })).toMatchObject({ status: 400, error: "Invalid request" })
  })
})

describe("broadcast fields", () => {
  it("allows a player_action and rejects anything else or a huge eventData", () => {
    expect(parseBroadcastFields({ eventType: "player_action" })).toEqual({
      ok: true,
      eventType: "player_action",
    })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: { text: "hello" } })).toMatchObject({
      ok: true,
      eventData: { text: "hello" },
    })
    expect(parseBroadcastFields({ eventType: "narration" })).toMatchObject({ ok: false, status: 400 })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: [] })).toMatchObject({ status: 400 })
    expect(parseBroadcastFields({ eventType: "player_action", eventData: { text: "x".repeat(2001) } })).toMatchObject({
      status: 400,
    })
  })
})