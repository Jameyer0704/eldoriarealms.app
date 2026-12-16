import { crossings, crossingGuidance, dilemma, type CrossingRoute } from "./court-crossing"
import { glassFinch, finchGuidance } from "./glass-finch"
import { harborAnswer } from "./harbor-draft"
import { beginCourt, type CourtRecord } from "./court-record"
import { courtLetter } from "./court-letter"
import { formatPlayerActionMessage } from "./events"
import { tideView, type TideSave } from "./tideglass"

function noteFor(save: TideSave, deferred: boolean) {
  const { ally, evidence, witnessWatch } = tideView(save)
  const captain = save.moves[0] === "ferry"
  const name = ally.name
  if (deferred)
    return {
      heading: "An envelope left open",
      message: captain
        ? "Take your time. I’ll leave the blue thread on the hook. Pull it when you want me to come up."
        : "Take your time. I’ve left the date blank in my book. You can choose the night.",
    }
  if (evidence)
    return {
      heading: "A stamp in green wax",
      lead: "The old clerk presses the seal to the ledger. A green clock face blooms through the paper.",
      message: `I checked the receipt for the ${evidence.item.toLowerCase()}. The green seal belongs to the House of Tides. That house went under before either of us was born.`,
      draft: `I ask ${name} to bring the receipt for the ${evidence.item.toLowerCase()} to the last surviving clerk of the House of Tides.`,
    }
  if (save.moves[6] === "solo")
    return {
      heading: "On the far shore",
      lead: "The youngest of the twelve recognizes the address. His mother used to wind the clock there.",
      message:
        "I’m staying here. The woman who sold me the ticket still has a book of unused names. I’ve enclosed her address in case one of the twelve needs it.",
      draft: "I take the ticket seller’s address to the twelve and ask who wants to go with me.",
    }
  if (witnessWatch?.decision === "signal")
    return {
      heading: "One light for home",
      lead: "The third flash falls on the quay clock. Its hands have stopped.",
      message:
        "Someone in the customs house is using our signal backwards. The warning comes first. The light for home comes last.",
      draft: `I ask ${name} to keep the lamp dark while I watch for a third signal.`,
    }
  if (witnessWatch?.decision === "rota")
    return {
      heading: "Between watches",
      lead: "The corridor narrows to a door behind the face of the quay clock.",
      message:
        "I’ve borrowed a lamp from the keeper. Look through the keyhole at the change of watch. There’s a second corridor on the other side at midnight.",
      draft: `I wait for ${name} at the change of watch to look for the second corridor together.`,
    }
  if (witnessWatch?.decision === "exchange" && save.moves[2] !== "dance")
    return {
      heading: "The clerk’s thumb",
      lead: "The ink slides across the page and draws a clock with thirteen marks.",
      message:
        "There’s a crescent of ink on the back of the release. I watched the clerk sign three names today without once touching a pen.",
      draft: `I ask ${name} to help me compare the ink on the release to the clerk’s other signatures.`,
    }
  if (save.moves[2] === "dance")
    return {
      heading: "The last bar of the waltz",
      lead: captain
        ? "Ysra turns the token over in your palm. On the back, the quay clock strikes thirteen."
        : "Orren hums the fifth note. Across the harbor the quay clock sings it back.",
      message: captain
        ? "I can steer in a crosswind but I’ve never learned that turn. If you’re willing to teach me, I’ll bring the old music box. Someone has tucked a ferry token under the spring."
        : "The score is a star chart. I found the first four notes above the garden wall. If you’d like another dance, we could look for the fifth together.",
      draft: captain
        ? "I offer Ysra my hand for the turn, then ask her to show me the token inside the music box."
        : "I ask Orren to trace the last bar of the waltz with me against the garden sky.",
    }
  if (save.moves[2] === "defy")
    return {
      heading: "Two versions of midnight",
      lead: "The clock keeper holds up a green glove. “I wondered when someone would ask.”",
      message:
        "We disagree about almost everything. Yet we both remember the clerk taking off a green glove. In the official account, the clerk has only one hand.",
      draft: `I bring both accounts to ${name} and ask who wore the other green glove.`,
    }
  return captain
    ? {
        heading: "The passenger’s second name",
        lead: "Linet opens the purse. A tiny cog rolls out. “My sister used to mend the quay clock.”",
        message:
          "Her name is Linet. She signed once for herself and once for a sister she hasn’t seen in twelve years. This morning the sister’s fare came back in a sealed purse.",
        draft:
          "I ask Ysra to bring Linet and the sealed purse to a quiet table before the ferry leaves.",
      }
    : {
        heading: "The extra night",
        lead: "Orren tips the glass. In its depths the quay clock runs an hour ahead of the stars.",
        message:
          "I was wrong about the date. Someone slipped an entire night between two tides. I’ve found its reflection in the observatory glass.",
        draft: "I ask Orren to show me the missing night in the glass before the next tide.",
      }
}

// A letter can cross the water even if the companion chose to stay behind.
function returnLetter(save: TideSave, route: CrossingRoute, name: string) {
  const publicWay = route.id === "stairs"
  const captain = save.moves[0] === "ferry"
  const news = publicWay
    ? captain
      ? "The fishmonger’s daughter wrote. Her mother is teaching the clerks to count by the dozen."
      : "I’ve seen the first twelve signatures. Someone has drawn a little staircase where the royal seal should be."
    : captain
      ? "Someone left two pairs of wet shoes under the pear tree. By morning there was a boot scraper there too."
      : "A light has appeared below the constellation of the Twins. I’ve left it off my chart."
  if (save.moves[6] === "solo")
    return {
      news,
      reply: "I like the life I’m making here. Tell me one small thing about yours.",
      draft: `I write to ${name} about the first ordinary morning since the crossing.`,
    }
  if (save.moves[2] === "dance")
    return {
      news,
      reply: "I still count three beats when I hear your name. May I send you the next verse?",
      draft: `I send ${name} the opening bars of our waltz and leave space for a second hand.`,
    }
  if (save.moves[2] === "defy")
    return {
      news,
      reply: "My account of that night is a page shorter than yours. Care to argue over breakfast?",
      draft: `I send ${name} my account with the last page folded shut and ask for theirs first.`,
    }
  return {
    news,
    reply:
      "I swore to tell you the truth. I was afraid of what we’d change. Was there a moment you were too?",
    draft: `I write to ${name} about the moment the clock stopped and ask what frightened them most.`,
  }
}

// Only a confirmed, unchanged action may advance one stage. Replay for
// older saves and new turns share the same transition table.
export function advanceCourt(save: TideSave, record: CourtRecord, action: string): CourtRecord {
  const letter = courtLetter(save)
  if (!letter || record.voyage !== save.moves.join(".")) return record
  switch (record.stage) {
    case "invited":
    case "deferred":
      if (action === letter.reply) return { ...record, stage: "postscript" }
      if (action === letter.defer) return { ...record, stage: "deferred" }
      break
    case "postscript":
      if (action === noteFor(save, false).draft) return { ...record, stage: "clock" }
      break
    case "clock": {
      const option = crossings.find((c) => c.draft === action)
      if (option) return { ...record, stage: "held", route: option.id }
      break
    }
    case "held":
    case "spent":
    case "answered": {
      const option = crossings.find((c) => c.id === record.route)
      if (!option) break
      if (record.stage === "held" && action === option.spend) return { ...record, stage: "spent" }
      if (record.stage === "spent" && action === returnLetter(save, option, letter.name).draft)
        return { ...record, stage: "answered" }
      const quest = glassFinch(save, record, letter.name)
      if (quest && !record.finch) {
        const chosen = quest.options.find((item) => item.draft === action)
        if (chosen) return { ...record, finch: { path: chosen.id, delivered: false } }
      } else if (
        quest?.chosen &&
        record.finch &&
        !record.finch.delivered &&
        action === quest.chosen.finish
      ) {
        return { ...record, finch: { ...record.finch, delivered: true } }
      } else if (quest?.chosen && record.finch?.delivered && !record.finch.signal) {
        const signal = harborAnswer(record.finch.path, action)
        if (signal) return { ...record, finch: { ...record.finch, signal } }
      }
    }
  }
  return record
}

export function savedPostscript(save: TideSave, record: CourtRecord) {
  const letter = courtLetter(save)
  if (!letter || record.stage === "invited" || record.voyage !== save.moves.join(".")) return
  const note = noteFor(save, record.stage === "deferred")
  const route = crossings.find((c) => c.id === record.route)
  const followed = record.stage === "clock" || !!route
  const spent = record.stage === "spent" || record.stage === "answered"
  return {
    ...note,
    followed,
    finch: glassFinch(save, record, letter.name),
    returnLetter:
      spent && route
        ? { ...returnLetter(save, route, letter.name), answered: record.stage === "answered" }
        : undefined,
    crossing: followed && note.lead ? { lead: note.lead, route, spent } : undefined,
    name: letter.name,
    draft: note.draft ?? letter.reply,
    deferred: !note.draft,
  }
}

type LegacyEvents = ReadonlyArray<{ event_type: string; message: string; player_id: string | null }>

export function recoverCourt(
  save: TideSave,
  events: LegacyEvents,
  playerId: string,
  hero: string | null,
) {
  const prefix = formatPlayerActionMessage(hero, "")
  let record = beginCourt(save)
  let pending: string | undefined
  for (const event of events) {
    if (event.event_type === "player_action") {
      pending =
        event.player_id === playerId && event.message.startsWith(prefix)
          ? event.message.slice(prefix.length)
          : undefined
    } else if (event.event_type === "narration" && pending) {
      if (event.player_id === playerId && event.message.trim())
        record = advanceCourt(save, record, pending)
      pending = undefined
    }
  }
  return record
}

export function courtPostscript(
  save: TideSave,
  events: LegacyEvents,
  playerId: string,
  hero: string | null,
) {
  return savedPostscript(save, recoverCourt(save, events, playerId, hero))
}

export type CourtPostscript = ReturnType<typeof courtPostscript>

export function courtGuidance(note: CourtPostscript, action: string) {
  if (!note) return ""
  if (note.deferred)
    return action === note.draft
      ? "\nThe player is returning to the open invitation from " + note.name + "."
      : "\n" +
          note.name +
          " agreed to wait for a reply. Leave the invitation open without pressing the player."
  const fact = note.crossing
    ? crossingGuidance(note.crossing, action)
    : note.lead && action === note.draft
      ? note.lead + " " + dilemma + " Leave the choice open."
      : note.message
  return (
    "\nCourt letter already answered. Preserve these story facts without repeating the scene: " +
    fact +
    finchGuidance(note.finch, action) +
    (note.returnLetter?.answered
      ? " The morning reply to " + note.name + " was delivered. Do not repeat the invitation."
      : note.returnLetter
        ? " Latest message from " +
          note.name +
          ": " +
          note.returnLetter.news +
          " " +
          note.returnLetter.reply
        : "")
  )
}
