import fs from "node:fs"
import path from "node:path"
import { describe, expect, it } from "vitest"

function read(rel: string): string {
  return fs.readFileSync(path.join(process.cwd(), rel), "utf8")
}

describe("explore E5 UI markup", () => {
  it("shop sheet uses spec copy and 44px tap targets", () => {
    const css = read("components/explore/shop/explore-shop.module.css")
    expect(css).toMatch(/min-height:\s*44px/)
    const tsx = read("components/explore/shop/explore-shop-sheet.tsx")
    expect(tsx).toMatch(/Buy/)
    expect(tsx).toMatch(/Sell/)
    expect(tsx).toMatch(/gold/)
    expect(tsx).toMatch(/Sold out for now/)
  })

  it("inventory bar and loot toast follow satchel copy", () => {
    const invCss = read("components/explore/inventory/explore-inventory.module.css")
    expect(invCss).toMatch(/min-height:\s*44px/)
    const inv = read("components/explore/inventory/explore-inventory-bar.tsx")
    expect(inv).toMatch(/Satchel/)
    expect(inv).toMatch(/Your satchel is light/)

    const loot = read("components/explore/loot/explore-loot-popup.tsx")
    expect(loot).toMatch(/Found/)
    expect(loot).toMatch(/Take all/)
  })

  it("stage wires economy overlays", () => {
    const stage = read("components/explore/explore-stage.tsx")
    expect(stage).toMatch(/useExploreEconomyActions/)
    expect(stage).toMatch(/ExploreShopSheet/)
    expect(stage).toMatch(/ExploreInventoryBar/)
  })
})