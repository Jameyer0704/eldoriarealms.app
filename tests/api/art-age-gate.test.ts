import { beforeEach, describe, expect, it, vi } from "vitest"

const getAuthSession = vi.fn()
const isAdultUserId = vi.fn()
const peekGeneratedArt = vi.fn()
const getArtImagePayload = vi.fn()
const generateOpenRouterImage = vi.fn()
const evaluateSpendBreaker = vi.fn()
const recordAiCall = vi.fn()
const countRows = vi.fn()

vi.mock("@/lib/auth", () => ({
  getAuthSession: (...args: unknown[]) => getAuthSession(...args),
  isAdultUserId: (...args: unknown[]) => isAdultUserId(...args),
}))

vi.mock("@/lib/art/cache", () => ({
  peekGeneratedArt: (...args: unknown[]) => peekGeneratedArt(...args),
}))

vi.mock("@/lib/art/image-bytes", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/art/image-bytes")>()
  return {
    ...actual,
    getArtImagePayload: (...args: unknown[]) => getArtImagePayload(...args),
  }
})

vi.mock("@/lib/ai/openrouter-image", () => ({
  generateOpenRouterImage: (...args: unknown[]) => generateOpenRouterImage(...args),
}))

vi.mock("@/lib/billing/spend-breaker", () => ({
  evaluateSpendBreaker: (...args: unknown[]) => evaluateSpendBreaker(...args),
}))

vi.mock("@/lib/billing/quota", () => ({
  recordAiCall: (...args: unknown[]) => recordAiCall(...args),
}))

vi.mock("@/lib/db/index", () => ({
  db: {
    select: () => ({
      from: () => ({
        where: () => countRows(),
      }),
    }),
  },
}))

import { GET } from "@/app/api/art/[assetKey]/route"
import { LIBRARY_ART_PLACEHOLDER_PATH, readStaticArtForKey } from "@/lib/art/static-art"

const ASSET_KEY = "moment.opening_inn"

function artRequest(): Request {
  return new Request(`http://localhost/api/art/${ASSET_KEY}`)
}

function artContext() {
  return { params: Promise.resolve({ assetKey: ASSET_KEY }) }
}

async function expectStaticArt(res: Response) {
  expect(res.status).toBe(200)
  expect(res.headers.get("content-type") ?? "").toMatch(/^image\//)
  const body = Buffer.from(await res.arrayBuffer())
  expect(body.byteLength).toBeGreaterThan(0)
  const placeholder = await readStaticArtForKey(ASSET_KEY)
  expect(placeholder?.path).toBe(LIBRARY_ART_PLACEHOLDER_PATH)
}

describe("library art age gate", () => {
  beforeEach(() => {
    getAuthSession.mockReset()
    isAdultUserId.mockReset()
    peekGeneratedArt.mockReset()
    getArtImagePayload.mockReset()
    generateOpenRouterImage.mockReset()
    evaluateSpendBreaker.mockReset()
    recordAiCall.mockReset()
    countRows.mockReset()

    peekGeneratedArt.mockResolvedValue(null)
    getAuthSession.mockResolvedValue({ user: { id: "user-1" } })
    countRows.mockResolvedValue([{ count: 0 }])
    evaluateSpendBreaker.mockResolvedValue({ allowed: true })
    recordAiCall.mockResolvedValue("audit-1")
    getArtImagePayload.mockResolvedValue({
      bytes: Buffer.from("generated-art"),
      contentType: "image/webp",
      immutable: true,
    })
  })

  it("returns static art for an under-18 account and never calls the provider", async () => {
    isAdultUserId.mockResolvedValue(false)

    const res = await GET(artRequest(), artContext())

    await expectStaticArt(res)
    expect(isAdultUserId).toHaveBeenCalledWith("user-1")
    expect(getArtImagePayload).not.toHaveBeenCalled()
    expect(generateOpenRouterImage).not.toHaveBeenCalled()
    expect(recordAiCall).not.toHaveBeenCalled()
    expect(evaluateSpendBreaker).not.toHaveBeenCalled()
  })

  it("leaves adult generation unchanged", async () => {
    isAdultUserId.mockResolvedValue(true)

    const res = await GET(artRequest(), artContext())

    expect(res.status).toBe(200)
    expect(Buffer.from(await res.arrayBuffer()).toString()).toBe("generated-art")
    expect(getArtImagePayload).toHaveBeenCalledTimes(1)
    expect(getArtImagePayload).toHaveBeenCalledWith(ASSET_KEY, expect.any(Function))
    expect(recordAiCall).toHaveBeenCalled()
  })

  it("returns static art when the signed-in account age is unknown", async () => {
    isAdultUserId.mockResolvedValue(false)

    const res = await GET(artRequest(), artContext())

    await expectStaticArt(res)
    expect(getArtImagePayload).not.toHaveBeenCalled()
    expect(generateOpenRouterImage).not.toHaveBeenCalled()
    expect(recordAiCall).not.toHaveBeenCalled()
  })
})
