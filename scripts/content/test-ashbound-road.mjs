// Regression test: node batch-08-ashbound/src/test-ashbound-road.mjs [content-directory]
// Uses temporary copies only; never changes the source content.
import fs from "node:fs"
import os from "node:os"
import path from "node:path"
import assert from "node:assert/strict"
import { spawnSync } from "node:child_process"
import { fileURLToPath } from "node:url"

const validator = process.env.VALIDATOR_UNDER_TEST || fileURLToPath(new URL("./validate-all-with-08.mjs", import.meta.url))
const source = path.resolve(process.argv[2] ?? process.cwd())
const temp = fs.mkdtempSync(path.join(os.tmpdir(), "eldoria-ashbound-road-"))

function run(name, removeTarget) {
  const dir = path.join(temp, name)
  for (const kind of ["quests", "items", "locations", "dialogue"]) {
    fs.mkdirSync(path.join(dir, kind), { recursive: true })
    for (const file of fs.readdirSync(path.join(source, kind)).filter(f => f.endsWith(".json")))
      fs.copyFileSync(path.join(source, kind, file), path.join(dir, kind, file))
  }
  if (removeTarget) {
    const file = path.join(dir, "locations", "batch-08-ashbound.json")
    const records = JSON.parse(fs.readFileSync(file, "utf8"))
    fs.writeFileSync(file, JSON.stringify(records.filter(l => l.id !== "ashbound-road"), null, 2))
  }
  const result = spawnSync(process.execPath, [validator], { cwd: dir, encoding: "utf8" })
  assert.equal(result.status, 0, result.stderr || result.stdout)
  const lines = result.stdout.split("\n")
  const line7 = lines.find(l => l.startsWith("batch-07 extra ERRORS")) ?? ""
  const line8 = lines.find(l => l.startsWith("batch-08 extra ERRORS")) ?? ""
  if (removeTarget) {
    assert.match(line7, /loc-silkwood-red-ridge links undefined ashbound-road/)
    assert.match(result.stdout, /unknown location ashbound-road/)
    assert.match(line8, /ashbound-road not defined/)
  } else {
    assert.equal(line7, "batch-07 extra ERRORS 0 []")
    assert.equal(line8, "batch-08 extra ERRORS 0 []")
    assert.ok(lines.includes("ERRORS 0 []"), "general validation errors")
    assert.ok(lines.includes("loc-silkwood-red-ridge -> ashbound-road reciprocal: true"))
  }
  console.log("PASS " + name + ": " + line7 + " | " + line8)
}

try {
  run("defined-in-later-batch", false)
  run("undefined-target", true)
} finally {
  fs.rmSync(temp, { recursive: true, force: true })
}
