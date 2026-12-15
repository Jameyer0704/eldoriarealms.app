import { readFileSync, readdirSync } from "node:fs"
import { join } from "node:path"
import { describe, expect, it } from "vitest"

// Configuration only. Never import or execute a maintenance command here.
const retired = /\b(?:seed[-_:]?admin|admin[-_:]?seed)\b/i

describe("retired admin seeder", () => {
  it("keeps the executable out of the scripts directory", () => {
    expect(readdirSync("scripts").some((file) => retired.test(file))).toBe(false)
  })

  it("has no package maintenance entry point", () => {
    const { scripts } = JSON.parse(readFileSync("package.json", "utf8"))
    expect(retired.test(JSON.stringify(scripts))).toBe(false)
  })

  it("has no workflow invoking the retired command", () => {
    const directory = ".github/workflows"
    const workflows = readdirSync(directory).filter((file) => /\.ya?ml$/i.test(file))
    for (const file of workflows) {
      expect(retired.test(readFileSync(join(directory, file), "utf8")), file).toBe(false)
    }
  })
})
