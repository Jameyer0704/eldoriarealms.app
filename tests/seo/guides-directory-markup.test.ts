import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"
import { allPublicSitemapPaths } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("guides directory markup", () => {
  it("is a static page with filters, guide links, and no horizontal scroll", () => {
    const page = read("app/guides/page.tsx")
    expect(page).toMatch(/publicPageMetadata/)
    expect(page).toMatch(/path:\s*"\/guides"/)
    expect(page).toMatch(/serializeJsonLd/)
    expect(page).toMatch(/guidesCollectionJsonLd/)
    expect(page).toMatch(/guidesItemListJsonLd/)
    expect(page).toMatch(/guidesBreadcrumbJsonLd/)
    expect(page).toMatch(/getAuthSession/)
    expect(page).toMatch(/signedIn/)
    expect(page).not.toMatch(/use client/)
    const client = read("app/guides/guides-directory-client.tsx")
    expect(read("lib/seo/guides-directory.ts")).toMatch(/All Guides/)
    expect(client).toMatch(/aria-pressed/)
    expect(client).toMatch(/min-h-11/)
    expect(client).toMatch(/flex flex-wrap/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/guideHref/)
    expect(client).toMatch(/Read guide/)
    expect(client).toMatch(/PrimaryAction href="\/"/)
    expect(client).toMatch(/Play Eldoria/)
    expect(client).toMatch(/signedIn/)
    expect(client).toMatch(/QuietLink/)
    expect(client).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(allPublicSitemapPaths()).toContain("/guides")
    expect(read("components/legal/site-footer.tsx")).toMatch(/href: "\/guides", label: "Guides"/)
    expect(read("components/marketing/play-landing.tsx")).toMatch(/href="\/guides"/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/breadcrumbListJsonLd/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/name: "Guides"/)
    expect(read("app/play/[slug]/page.tsx")).toMatch(/path: "\/guides"/)
  })
})