import { describe, expect, it } from "vitest"
import fs from "node:fs"
import path from "node:path"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("realm article markup", () => {
  it("serializes two JSON-LD scripts and does not render an image", () => {
    const article = read("components/marketing/realm-article.tsx")
    expect(article).toMatch(/serializeJsonLd/)
    expect(article).toMatch(/creativeWorkJsonLd/)
    expect(article).toMatch(/breadcrumbJsonLd/)
    expect(article).toMatch(/History/)
    expect(article).toMatch(/Factions/)
    expect(article).toMatch(/Landmarks/)
    expect(article).toMatch(/Companions/)
    expect(article).toMatch(/min-h-11/)
    expect(article).toMatch(/break-words/)
    expect(article).toMatch(/href="\/worlds"/)
    expect(article).toMatch(/>\s*Worlds\s*<\/Link>/)
    expect(article).not.toMatch(/JSON\.stringify/)
    expect(article).not.toMatch(/<img|next\/image|CachedArtImage|dangerouslySetInnerHTML\{\{ __html: JSON/i)
    expect(article).not.toMatch(/mature|nsfw|21\+/i)
  })

  it("serves realms from the existing slug route and 404s unknown slugs", () => {
    const page = read("app/world/[slug]/page.tsx")
    expect(page).toMatch(/generateStaticParams/)
    expect(page).toMatch(/worldRealmBySlug/)
    expect(page).toMatch(/lorePageBySlug/)
    expect(page).toMatch(/notFound\(\)/)
    expect(page).toMatch(/dynamicParams = false/)
    expect(page).toMatch(/dynamic = "force-static"/)
    expect(page).toMatch(/primaryLabel="Play this tale"/)
    expect(page).toMatch(/signupRedirect/)
    expect(page).toMatch(/scenarioId/)
    expect(page).not.toMatch(/use client/)
    expect(page).not.toMatch(/mature|nsfw|21\+/i)
  })
})