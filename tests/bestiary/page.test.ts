// @vitest-environment jsdom
import { act, createElement } from "react"
import { createRoot, type Root } from "react-dom/client"
import { renderToStaticMarkup } from "react-dom/server"
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"
import BestiaryPage from "@/app/bestiary/page"
import { bestiary } from "@/app/bestiary/catalog"

const page = () => createElement(BestiaryPage)

it("ships a readable field guide before JavaScript runs", () => {
  const html = document.createElement("div")
  html.innerHTML = renderToStaticMarkup(page())
  expect(html.querySelector("h1")?.textContent).toMatch(/bestiary/i)
  expect(html.querySelectorAll("li details")).toHaveLength(21)
  expect(html.textContent).toMatch(/encounter.*vary/i)
  for (const label of ["Armor class", "Average hit points", "Challenge rating", "Hit dice"]) {
    expect(html.querySelector("details")?.textContent).toContain(label)
  }
})

describe("bestiary controls", () => {
  let host: HTMLElement
  let root: Root
  const rows = () =>
    Array.from(
      host.querySelectorAll<HTMLDetailsElement>(
        'ul[aria-label="Creatures"] li:not([hidden]) details',
      ),
    )
  const names = () => rows().map((row) => row.querySelector("strong")?.textContent)
  const search = () => host.querySelector<HTMLInputElement>('input[type="search"]')!
  const select = (label: string) =>
    host.querySelector<HTMLSelectElement>(`select[aria-label="${label}"]`)!

  function type(value: string) {
    const input = search()
    const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!
    act(() => {
      setter.call(input, value)
      input.dispatchEvent(new Event("input", { bubbles: true }))
    })
  }

  function choose(control: HTMLSelectElement, value: string) {
    act(() => {
      control.value = value
      control.dispatchEvent(new Event("change", { bubbles: true }))
    })
  }

  function clickButton(scope: Element, label: string) {
    const button = Array.from(scope.querySelectorAll("button")).find(
      (item) => (item.getAttribute("aria-label") ?? item.textContent?.trim()) === label,
    )
    expect(button, label).toBeDefined()
    act(() => button!.click())
  }

  function comparison() {
    const dialog = host.querySelector("dialog")!
    expect(dialog).toBeTruthy()
    // jsdom lacks the native dialog methods. Browser checks cover modality, Escape and focus.
    dialog.showModal = () => {
      dialog.open = true
    }
    dialog.close = () => {
      dialog.open = false
      dialog.dispatchEvent(new Event("close"))
    }
    return dialog
  }

  beforeEach(() => {
    vi.stubGlobal("IS_REACT_ACT_ENVIRONMENT", true)
    host = document.createElement("div")
    document.body.append(host)
    root = createRoot(host)
    act(() => root.render(page()))
  })

  afterEach(() => {
    act(() => root.unmount())
    host.remove()
    vi.unstubAllGlobals()
  })

  it("provides a working return link to the search field after the last creature", () => {
    const link = host.querySelector<HTMLAnchorElement>('a[href="#creature-search"]')
    expect(link?.textContent).toMatch(/back to search/i)
    expect(document.getElementById(link!.hash.slice(1))).toBe(search())
    expect(
      rows().at(-1)!.compareDocumentPosition(link!) & Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy()
  })

  it("distinguishes overlapping names and keeps the correct dice and stats with each", () => {
    type("  WOLF  ")
    expect(names()).toEqual(["Dire Wolf", "Wolf"])
    expect(host.querySelector('[role="status"]')?.textContent).toContain("2 of 21")
    const [dire, wolf] = rows()
    expect(dire.textContent).toContain("5d10+10")
    expect(wolf.textContent).toContain("2d8+2")
    expect(dire.querySelector("summary")?.textContent).toMatch(/Armor class\s*14/)
    expect(wolf.querySelector("summary")?.textContent).toMatch(/Average hit points\s*11/)
    type("  dire   wO  ")
    expect(names()).toEqual(["Dire Wolf"])
  })

  it("finds the giant spider by either its full name or the game's short name", () => {
    for (const value of ["spider", "giant spider"]) {
      type(value)
      expect(names()).toEqual(["Giant Spider"])
      expect(rows()[0].textContent).toContain("4d10+4")
    }
    type("")
    expect(names().slice(4, 7)).toEqual(["Ghoul", "Giant Spider", "Gnoll"])
  })

  it("combines type with name, announces no results and restores focus on reset", () => {
    choose(select("Sort by"), "hp")
    choose(select("Creature type"), "Undead")
    expect(names()).toEqual(["Wraith", "Wight", "Ghoul", "Zombie", "Skeleton"])
    type("wolf")
    expect(rows()).toHaveLength(0)
    expect(host.querySelector('[role="status"]')?.textContent).toMatch(/0 of 21/)
    expect(host.textContent).toMatch(/no creatures/i)
    clickButton(host, "Clear filters")
    expect(document.activeElement).toBe(search())
    expect(search().value).toBe("")
    expect(select("Creature type").value).toBe("")
    expect(select("Sort by").value).toBe("hp")
    expect(rows()).toHaveLength(21)
  })

  it("keeps notes open across searches, empty results and type changes", () => {
    type("wolf")
    const [dire, wolf] = rows()
    act(() => {
      dire.querySelector("summary")!.click()
      wolf.querySelector("summary")!.click()
    })
    type("dire")
    expect(rows()).toHaveLength(1)
    choose(select("Creature type"), "Undead")
    expect(rows()).toHaveLength(0)
    choose(select("Creature type"), "")
    type("")
    expect(
      rows()
        .filter((row) => row.open)
        .map((row) => row.querySelector("strong")?.textContent),
    ).toEqual(["Dire Wolf", "Wolf"])
    act(() =>
      rows()
        .find((row) => row.querySelector("strong")?.textContent === "Wolf")!
        .querySelector("summary")!
        .click(),
    )
    type("rat")
    type("wolf")
    expect(rows().map((row) => row.open)).toEqual([true, false])
  })

  it("treats arbitrary input as literal search text, with no fallback creatures", () => {
    for (const value of ["gelatinous bureaucrat", ".*", "<img src=x>"]) {
      type(value)
      expect(rows()).toHaveLength(0)
      expect(host.querySelector('img[src="x"]')).toBeNull()
    }
    type("   ")
    expect(rows()).toHaveLength(21)
  })

  it("sorts numeric ratings and preserves zero, fractions and alphabetical ties", () => {
    const sort = select("Sort by")
    choose(sort, "cr-asc")
    expect(names().slice(0, 5)).toEqual(["Rat", "Bandit", "Cultist", "Kobold", "Goblin"])
    const values = rows().map((row) => row.querySelector("summary")?.textContent)
    expect(values[0]).toMatch(/Challenge rating\s*0/)
    expect(values[1]).toMatch(/Challenge rating\s*1\/8/)
    expect(values[4]).toMatch(/Challenge rating\s*1\/4/)
    expect(values[8]).toMatch(/Challenge rating\s*1\/2/)
    choose(sort, "cr-desc")
    expect(names().slice(0, 6)).toEqual([
      "Young Dragon",
      "Troll",
      "Wraith",
      "Owlbear",
      "Wight",
      "Ogre",
    ])
    choose(sort, "hp")
    expect(names().slice(0, 6)).toEqual([
      "Young Dragon",
      "Troll",
      "Wraith",
      "Ogre",
      "Owlbear",
      "Wight",
    ])
    choose(sort, "ac")
    expect(names().slice(0, 3)).toEqual(["Hobgoblin", "Young Dragon", "Bugbear"])
    choose(sort, "name")
    expect(names()[0]).toBe("Bandit")
  })

  it("keeps independently opened notes with their creatures when reordering", () => {
    const [bandit, bugbear] = rows()
    act(() => {
      bandit.querySelector("summary")!.click()
      bugbear.querySelector("summary")!.click()
    })
    choose(select("Sort by"), "cr-desc")
    expect(
      rows()
        .filter((row) => row.open)
        .map((row) => row.querySelector("strong")?.textContent),
    ).toEqual(["Bugbear", "Bandit"])
    expect(bandit.textContent).toContain("2d8+2")
    expect(bugbear.textContent).toContain("5d8+5")
    expect(bandit.textContent).toContain(bestiary.find((entry) => entry.name === "bandit")!.note)
    expect(bugbear.textContent).toContain(bestiary.find((entry) => entry.name === "bugbear")!.note)
  })

  it("compares two creatures from separate searches and keeps columns aligned after resorting", () => {
    const dialog = comparison()
    type("dire wolf")
    act(() => rows()[0].querySelector("summary")!.click())
    clickButton(rows()[0], "Compare Dire Wolf")
    expect(dialog.open).toBe(true)
    expect(select("First creature").value).toBe("dire wolf")
    expect(select("Second creature").value).toBe("")
    expect(
      select("Second creature").querySelector<HTMLOptionElement>('[value="dire wolf"]')?.disabled,
    ).toBe(true)
    clickButton(dialog, "Close comparison")
    type("spider")
    act(() => rows()[0].querySelector("summary")!.click())
    clickButton(rows()[0], "Compare Giant Spider")
    clickButton(dialog, "Close comparison")
    choose(select("Sort by"), "ac")
    type("not found")
    expect(rows()).toHaveLength(0)
    clickButton(host, "Compare creatures")
    const cells = Array.from(dialog.querySelectorAll("tr"), (row) =>
      Array.from(row.cells, (cell) => cell.textContent),
    )
    expect(cells).toEqual([
      ["Creature", "Dire Wolf", "Giant Spider"],
      ["Type", "Beast", "Beast"],
      ["Armor class", "14", "14"],
      ["Average HP", "37", "26"],
      ["Challenge rating", "1", "1"],
      ["Hit dice", "5d10+10", "4d10+4"],
    ])
    clickButton(dialog, "Close comparison")
    clickButton(host, "Clear filters")
    expect(
      rows()
        .filter((row) => row.querySelector("summary")?.textContent?.includes("Selected"))
        .map((row) => row.querySelector("strong")?.textContent),
    ).toEqual(["Dire Wolf", "Giant Spider"])
    clickButton(host, "Compare creatures")
    expect(select("Second creature").value).toBe("spider")
  })

  it("changes either comparison slot without losing filters, open notes or zero ratings", () => {
    const dialog = comparison()
    type("rat")
    choose(select("Creature type"), "Beast")
    act(() => rows()[0].querySelector("summary")!.click())
    clickButton(host, "Compare creatures")
    choose(select("First creature"), "rat")
    choose(select("Second creature"), "wolf")
    const values = () =>
      Array.from(dialog.querySelectorAll("tbody tr:last-child td"), (cell) => cell.textContent)
    expect(values()).toEqual(["1d4", "2d8+2"])
    expect(
      Array.from(dialog.querySelectorAll("tbody tr:nth-child(4) td"), (cell) => cell.textContent),
    ).toEqual(["0", "1/4"])
    choose(select("Second creature"), "kobold")
    expect(values()).toEqual(["1d4", "2d6-2"])
    choose(select("First creature"), "young dragon")
    expect(values()).toEqual(["13d10+39", "2d6-2"])
    choose(select("First creature"), "")
    expect(dialog.querySelector("table")).toBeNull()
    expect(select("Second creature").value).toBe("kobold")
    clickButton(dialog, "Clear comparison")
    expect(select("First creature").value).toBe("")
    expect(select("Second creature").value).toBe("")
    expect(document.activeElement).toBe(select("First creature"))
    clickButton(dialog, "Close comparison")
    expect(names()).toEqual(["Rat"])
    expect(rows()[0].querySelector("summary")?.textContent).not.toContain("Selected")
    expect(rows()[0].open).toBe(true)
    expect(search().value).toBe("rat")
    expect(select("Creature type").value).toBe("Beast")
  })

  it("keeps the second choice when adding the first from a row and rejects duplicate picks", () => {
    const dialog = comparison()
    clickButton(host, "Compare creatures")
    choose(select("Second creature"), "wolf")
    expect(
      select("First creature").querySelector<HTMLOptionElement>('[value="wolf"]')?.disabled,
    ).toBe(true)
    clickButton(dialog, "Close comparison")
    type("goblin")
    const goblin = rows().find((row) => row.querySelector("strong")?.textContent === "Goblin")!
    act(() => goblin.querySelector("summary")!.click())
    clickButton(goblin, "Compare Goblin")
    expect(select("First creature").value).toBe("goblin")
    expect(select("Second creature").value).toBe("wolf")
    choose(select("First creature"), "wolf")
    expect(select("First creature").value).toBe("goblin")
    expect(Array.from(dialog.querySelectorAll("thead th"), (cell) => cell.textContent)).toEqual([
      "Creature",
      "Goblin",
      "Wolf",
    ])
    clickButton(dialog, "Close comparison")
    const description = host
      .querySelector('[aria-label="Compare creatures"]')
      ?.getAttribute("aria-describedby")
    expect(document.getElementById(description!)?.textContent).toContain("Goblin and Wolf")
  })

  it("never overwrites an existing pair when another creature is opened", () => {
    const dialog = comparison()
    clickButton(host, "Compare creatures")
    choose(select("First creature"), "wolf")
    choose(select("Second creature"), "dire wolf")
    clickButton(dialog, "Close comparison")
    type("goblin")
    act(() => rows()[0].querySelector("summary")!.click())
    clickButton(rows()[0], "View comparison")
    expect(dialog.open).toBe(true)
    expect(select("First creature").value).toBe("wolf")
    expect(select("Second creature").value).toBe("dire wolf")
  })
})
