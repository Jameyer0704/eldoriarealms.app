import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"
import { allPublicSitemapPaths } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("worlds directory markup", () => {
  it("is a static page with filters, both links, and no horizontal scroll", () => {
    const page = read("app/worlds/page.tsx")
    expect(page).toMatch(/publicPageMetadata/)
    expect(page).toMatch(/path:\s*"\/worlds"/)
    expect(page).toMatch(/serializeJsonLd/)
    expect(page).toMatch(/worldsCollectionJsonLd/)
    expect(page).toMatch(/worldsItemListJsonLd/)
    expect(page).toMatch(/worldsBreadcrumbJsonLd/)
    expect(page).toMatch(/dynamic = "force-static"/)
    expect(page).not.toMatch(/use client/)
    const client = read("app/worlds/worlds-directory-client.tsx")
    expect(read("lib/seo/worlds-directory.ts")).toMatch(/All Realms/)
    expect(client).toMatch(/filter\.label/)
    expect(client).toMatch(/aria-pressed/)
    expect(client).toMatch(/min-h-11/)
    expect(client).toMatch(/flex flex-wrap/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/chronicleHref/)
    expect(client).toMatch(/Read chronicle/)
    expect(client).toMatch(/playHref/)
    expect(client).toMatch(/href="\/faq"/)
    expect(client).toMatch(/Questions/)
    expect(client).toMatch(/href="\/pricing"/)
    expect(client).toMatch(/Pricing/)
    expect(client).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(allPublicSitemapPaths()).toContain("/worlds")
    expect(read("components/legal/site-footer.tsx")).toMatch(/href: "\/worlds", label: "Worlds"/)
    expect(read("components/marketing/realm-article.tsx")).toMatch(/href="\/worlds"/)
  })
})