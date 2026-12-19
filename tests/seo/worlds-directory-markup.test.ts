import { describe, expect, it } from "vitest"
import { readFileSync } from "node:fs"
import path from "node:path"
import { allPublicSitemapPaths } from "@/lib/seo/public-routes"

function read(rel: string): string {
  return readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("worlds directory markup", () => {
  it("reuses the home route for /worlds bookmarks and keeps the directory client tap-friendly", () => {
    const page = read("app/worlds/page.tsx")
    expect(page).toMatch(/export \{ default, metadata \} from "\.\.\/page"/)
    expect(page).not.toMatch(/use client/)
    const home = read("app/page.tsx")
    expect(home).toMatch(/publicPageMetadata/)
    expect(home).toMatch(/getAuthSession/)
    const client = read("app/worlds/worlds-directory-client.tsx")
    expect(read("lib/seo/worlds-directory.ts")).toMatch(/All Realms/)
    expect(client).toMatch(/filter\.label/)
    expect(client).toMatch(/aria-pressed/)
    expect(client).toMatch(/min-h-11/)
    expect(client).toMatch(/flex flex-wrap/)
    expect(client).toMatch(/overflow-x-hidden/)
    expect(client).toMatch(/chronicleHref/)
    expect(client).toMatch(/Read chronicle/)
    expect(client).toMatch(/resolvePlayHref/)
    expect(client).toMatch(/Play this tale/)
    expect(client).toMatch(/PrimaryAction/)
    expect(client).toMatch(/QuietLink/)
    expect(client).not.toMatch(/overflow-x-auto|whitespace-nowrap|min-w-\[640px\]/)
    expect(allPublicSitemapPaths()).toContain("/worlds")
    expect(read("components/marketing/home-expanse.tsx")).toMatch(/href="\/worlds"/)
  })
})