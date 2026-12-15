import { it, expect } from "vitest"
import { courtLetter } from "@/lib/game/court-letter"
import { crossings } from "@/lib/game/court-crossing"
import { courtGuidance, courtPostscript } from "@/lib/game/court-postscript"
import { buildReaderJournal, buildAdventureJournal } from "@/lib/game/adventure-journal"
import { createEmptyStoryMemory } from "@/lib/game/story-memory"
import { readTide } from "@/lib/game/tideglass"

const sent = (text: string) => ({
  event_type: "player_action",
  player_id: "m",
  message: "**Mira:** " + text,
})
const reply = { event_type: "narration", player_id: "m", message: "The clock chimes." }
const turn = (text: string) => [sent(text), reply]
function fixture(side = "ferry", bond = "pact", extra: string[] = []) {
  const save = readTide({
    version: 1,
    moves: [side, "align", bond, "hide", ...extra, "court"],
    die: 9,
  })!
  const read = (events: (typeof reply)[]) => courtPostscript(save, events, "m", "Mira")!
  const letter = courtLetter(save)!
  const invited = turn(letter.reply)
  const follow = read(invited).draft
  const opened = [...invited, ...turn(follow)]
  return { save, read, invited, follow, opened, letter }
}
it.each(crossings)(
  "persists $id once and rewinds use, award and discovery independently",
  (route) => {
    const { read, opened } = fixture()
    const other = crossings.find((r) => r !== route)!
    const chosen = [...opened, ...turn(route.draft)]
    const again = [...chosen, ...turn(other.draft), ...turn(other.spend), ...turn(route.draft)]
    const redeemed = [...again, ...turn(route.spend)]
    expect(
      read(JSON.parse(JSON.stringify([...redeemed, ...turn(route.draft)]))).crossing,
    ).toMatchObject({ route, spent: true })
    expect(read(redeemed.slice(0, -1)).crossing).toMatchObject({ route, spent: false })
    expect(read(chosen.slice(0, -1)).crossing?.route).toBeUndefined()
    expect(read(opened.slice(0, -1)).crossing).toBeUndefined()
    expect(courtGuidance(read(opened), route.draft)).toContain(route.item + " held")
    expect(courtGuidance(read(chosen), other.draft)).not.toContain(other.item)
    expect(courtGuidance(read(again), route.spend)).toContain(route.ending)
    expect(courtGuidance(read(redeemed), route.spend)).toContain(route.item + " spent")
  },
)
it("ignores out of order, edited, empty, aborted, or another player's turns", () => {
  const { read, opened, invited, letter } = fixture()
  const route = crossings[0]
  expect(read([...turn(letter.defer), ...turn(route.draft)]).crossing).toBeUndefined()
  expect(read([...invited, ...turn(route.draft)]).crossing).toBeUndefined()
  const attempts = [
    ...turn(route.spend),
    ...turn(route.draft + " Maybe."),
    sent(route.draft),
    { ...reply, message: "   " },
    sent(route.draft),
    { ...reply, player_id: "other" },
    { ...sent(route.draft), player_id: "other" },
    reply,
    sent(route.draft),
    ...turn("I watch."),
    reply,
  ]
  const note = read([...opened, ...attempts])
  expect(note.crossing?.route).toBeUndefined()
  expect(courtGuidance(note, "secret player text")).not.toContain("secret player text")
  expect(read([...opened, ...attempts, ...turn(route.draft)]).crossing?.spent).toBe(false)
})
it.each([
  ["ferry", "pact", "Linet"],
  ["writ", "pact", "glass"],
  ["ferry", "defy", "green glove"],
  ["writ", "dance", "fifth note"],
  ["ferry", "dance", "token"],
])("connects the clue to the quay clock for %s %s", (side, bond, detail) => {
  const { read, invited, follow, opened } = fixture(side, bond)
  expect(courtGuidance(read(invited), follow)).toContain(detail)
  expect(read(opened).crossing?.lead).toContain(detail)
})
it("remembers the archive evidence and route after long free play", () => {
  const { read, opened } = fixture("writ", "pact", [
    "bell",
    "melt",
    "share",
    "break",
    "archive",
    "lbm",
    "witness",
    "loft",
    "signal",
    "answer",
  ])
  const note = read([
    ...opened,
    ...turn(crossings[1].draft),
    ...Array(50).fill(turn("Continue.")).flat(),
  ])
  expect(note.crossing?.lead).toContain("seal")
  expect(note.crossing?.route?.item).toBe("Pearl fare")
})

it.each(crossings)(
  "keeps the $id objective and world decision in the private reader after reload",
  (route) => {
    const { read, opened, save } = fixture()
    const memory = {
      ...createEmptyStoryMemory({ pronouns: "they/them", loveInterest: "anyone" }),
      tideglass: save,
      playerNotes: "DO_NOT_SHARE",
    }
    const initial = buildAdventureJournal(memory)
    const chosen = [...opened, ...turn(route.draft)]
    const held = buildReaderJournal(memory, read(chosen))
    expect(held.voyage?.goal).toContain(route.item)
    expect(held.voyage?.chapters.at(-1)?.complete).toBe(false)
    expect(held.decisions.map((d) => d.text)).not.toContain(route.ending)
    const spent = [...chosen, ...turn(route.spend)]
    const journal = buildReaderJournal(memory, read(spent))
    expect(journal.voyage?.goal).toContain("morning letter")
    expect(journal.voyage?.chapters.at(-1)?.complete).toBe(true)
    expect(journal.decisions.map((d) => d.text)).toContain(route.ending)
    expect(JSON.stringify(journal)).not.toContain("DO_NOT_SHARE")
    expect(buildAdventureJournal(memory)).toEqual(initial)
    expect(buildReaderJournal(memory, read(spent.slice(0, -1)))).toEqual(held)
  },
)
it.each([
  ["ferry", "pact", "afraid", "wet shoes"],
  ["writ", "dance", "three beats", "Twins"],
  ["writ", "defy", "breakfast", "Twins"],
  ["ferry", "dance", "one small thing", "wet shoes"],
])("honors the %s %s bond and only files a confirmed answer", (side, bond, tone, news) => {
  const { read, opened } = fixture(
    side,
    bond,
    tone === "one small thing" ? ["bell", "melt", "solo", "break"] : [],
  )
  const route = crossings[1]
  const spent = [...opened, ...turn(route.draft), ...turn(route.spend)]
  expect(read(spent.slice(0, -1)).returnLetter).toBeUndefined()
  const morning = read(spent).returnLetter!
  expect(morning.news).toContain(news)
  expect(morning.reply).toContain(tone)
  expect(courtGuidance(read(spent), morning.draft)).toContain(news)
  expect(read([...spent, ...turn(morning.draft + " Maybe.")]).returnLetter?.answered).toBe(false)
  expect(read([...spent, sent(morning.draft)]).returnLetter?.answered).toBe(false)
  const done = read([...spent, ...turn(morning.draft)])
  expect(done.returnLetter?.answered).toBe(true)
  expect(courtGuidance(done, "Continue.")).not.toContain(news)
})
