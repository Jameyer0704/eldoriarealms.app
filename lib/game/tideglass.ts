import { placeLabel } from "@/lib/game/place-label"
import { tideRoll } from "./tide-roll"
import { readOuting, takeOuting, type Outing } from "./harbor-outing"
import { dateMemory } from "./harbor-date"
import { quayLead, type QuayMove } from "./quay-leads"
import { witnessWatch, type WatchMove } from "./witness-watch"
import { saltArchive, type ArchiveMove } from "./salt-archive"
import { bellBelow } from "./bell-below"

// Only action ids and the server dice are stored. Replay derives every reward,
// available exit and journal line from a bounded, versioned record.
export type TideAction =
  | "ferry"
  | "writ"
  | "align"
  | "trade"
  | "dance"
  | "pact"
  | "defy"
  | "publish"
  | "hide"
  | "restore"
  | "court"
  | "bell"
  | "melt"
  | "dive"
  | "share"
  | "solo"
  | "break"
  | "sing"
  | "pay"
  | ArchiveMove
  | WatchMove
  | QuayMove
export type TideSave = { version: 1; moves: TideAction[]; die?: number; diveDie?: number; outing?: Outing }
export const isTideComplete = (save: TideSave) => save.moves.at(-1) === "court"
export const lastTideStep = 14
export const tideStart = (): TideSave => ({ version: 1, moves: [] })
export const tidePlaces = [
  "Lantern Quay",
  "Tide Observatory",
  "Moon Garden",
  "Lantern Quay",
  "Lantern Quay",
  "Tide Observatory",
  "Moon Garden",
  "Lantern Quay",
  "Lantern Quay",
  "Salt Archive",
  "Hall of Echoes",
  "Lantern Quay",
  "Witness chambers",
  "Lantern Quay",
  "Lantern Quay",
  "The Sunken Court",
]
export const watches = [
  "Dusk",
  "First bell",
  "Midnight",
  "Low tide",
  "Dawn",
  "High tide",
  "Second midnight",
  "Ebb tide",
  "Homecoming",
  "Under the pier",
  "Flood tide",
  "The next crossing",
  "The first watch",
  "Before sunrise",
  "First light",
  "Next night",
]
export const tideCast = [
  {
    name: "Ysra Venn",
    age: 31,
    role: "Ferry captain",
    aim: "Get the last twelve passengers across before the court erases their names.",
    route: [0, 0, 2, 0, 0, 0, 2, 0, 0],
  },
  {
    name: "Orren Vale",
    age: 35,
    role: "Royal astronomer",
    aim: "Prove the court has been selling places on the tide register.",
    route: [0, 1, 2, 0, 1, 1, 2, 0, 1],
  },
] as const

export const relics = {
  ferry: {
    name: "Wakeglass",
    effect: "Reveals a second moon in the tide lens. Adds 4 to alignment.",
  },
  writ: {
    name: "Seal of the Ninth Bell",
    effect: "Unlocks the brass calibration ring. Adds 6 to alignment.",
  },
}
export type TideOption = { id: TideAction; label: string; stake: string }

// Replay legal choices, including all conditional exits, from a bounded history.
// Original five-move saves ending with "court" remain terminal.
export function readTide(raw: unknown): TideSave | undefined {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return
  const { version, moves, die, diveDie } = raw as TideSave
  if (version !== 1 || !Array.isArray(moves) || moves.length > lastTideStep + 1) return
  const save = tideStart()
  for (const id of moves) {
    if (!tideView(save).choices.some((option) => option.id === id)) return
    if (id === "align" || id === "dive") {
      const value = id === "align" ? die : diveDie
      if (!value || !Number.isInteger(value) || value < 1 || value > 20) return
      if (id === "align") save.die = value
      else save.diveDie = value
    }
    save.moves.push(id)
  }
  if (save.die !== die || save.diveDie !== diveDie) return
  const outing = readOuting((raw as TideSave).outing)
  if (outing && (!outing.danced || save.moves[2] === "dance") &&
      (!isTideComplete(save) || outing.at === "story")) save.outing = outing
  return save
}

export function tideView(save: TideSave) {
  const [side, lens, bond, ending] = save.moves
  const step = save.moves.length
  const ferry = side === "ferry"
  const ally = tideCast[ferry ? 0 : 1]
  const rival = tideCast[ferry ? 1 : 0]
  const item = side ? relics[ferry ? "ferry" : "writ"] : undefined
  const bonus = ferry ? 4 : 6
  const alignment = tideRoll(bonus, save.die)
  const proof = lens === "trade" || alignment.success
  const canRestore = proof && bond !== "defy"
  const originalTie =
    bond === "dance"
      ? "Courting"
      : bond === "pact"
        ? "Sworn allies"
        : bond === "defy"
          ? "Rivals"
          : "In your debt"
  const journal: string[] = []
  if (item)
    journal.push(
      ferry
        ? "You slipped the tide register to Ysra. Her last ferry left with twelve nameless passengers."
        : "You gave Orren the register. Twelve passengers stayed ashore under guard while he copied the forged seals.",
    )
  if (lens)
    journal.push(
      lens === "trade"
        ? `The lens took your ${item?.name} in exchange for a perfect copy of the missing names.`
        : `${alignment.result} ${proof ? "Twelve names bloom in the lens." : "The lens cracks. Only the minister’s signature survives."}`,
    )
  if (bond)
    journal.push(
      bond === "dance"
        ? `${ally.name} drew you into a slow turn beneath the pears. You agreed to a second dance at dawn.`
        : bond === "pact"
          ? `${ally.name} tied a white thread around your wrist. You promised to testify together.`
          : `You refused ${ally.name}’s terms. ${rival.name} will carry your account instead.`,
    )
  if (ending)
    journal.push(
      ending === "restore"
        ? "Two signatures set the stolen names back in the register. Twelve families wake to a knock at the door."
        : ending === "publish"
          ? "The minister’s signature hangs above the customs gate. His clerks flee, leaving the register in public hands."
          : "You sink the evidence in a sealed lantern. The ferry runs free of inspections, but the minister keeps his chair.",
    )
  let scene = ""
  let dialogue = ""
  let choices: TideOption[] = []
  const bell = bellBelow(save, ally.name, item?.name ?? "", originalTie)
  journal.push(...bell.journal)
  const heldRelic = lens !== "trade" && save.moves[5] !== "melt"
  const heldSilver = bell.silver && save.moves[7] !== "break"
  const archive = saltArchive(save, ally.name, heldRelic ? item?.name : undefined, heldSilver)
  if (archive) journal.push(...archive.journal)
  const watch = witnessWatch(save, ally.name, !!archive?.correct)
  if (watch) journal.push(...watch.journal)
  const lead = watch?.decision && quayLead(save)
  const evidence = lead?.evidence
  if (evidence) journal.push(evidence.record)
  const writKept =
    !!archive?.correct && archive.decision !== "mirror" && watch?.decision !== "exchange"
  const pledged = archive?.decision === "pledge"
  const court: TideOption = {
    id: "court",
    label: "Enter the Sunken Court",
    stake: "Continue with the AI narrator. Your journal stays with the tale.",
  }
  switch (step) {
    case 0:
      scene =
        "At Harbor Docks, the last ferry waits with one lamp lit while twelve names fade from the passenger book in your hands. Captain Ysra Venn holds the gangplank. Orren Vale watches from the observatory stair, one finger on the warning bell."
      dialogue =
        "“Last ferry,” Ysra says. “Those names go with you, or they stay here and vanish.” Orren adds, “Hold the ferry. I can prove who cut the list.”"
      choices = [
        {
          id: "ferry",
          label: "Cast off with Ysra",
          stake: "Get all twelve passengers across now. Ysra gives you a charm for the next check (+4).",
        },
        {
          id: "writ",
          label: "Trust Orren with the book",
          stake: "Keep the passengers ashore while he copies the evidence. His seal helps with the next check (+6).",
        },
      ]
      break
    case 1:
      scene = ferry
        ? "Ysra ferries you to the observatory steps and presses a bead of salt glass into your palm. Above, Orren is shuttering the great lens."
        : "Orren unpins his seal and lets you into the copper dome. Far below, twelve lanterns wait on the quay."
      dialogue = ferry
        ? "“You’ve saved their skins,” Orren says. “Care to try for their names?”"
        : "“I can lose my post for this.” Orren steadies the ring. “You might lose a good deal more.”"
      choices = [
        {
          id: "align",
          label: "Align the tide lens",
          stake: `Keep your relic (+ ${bonus}). A miss costs the names.`,
        },
        {
          id: "trade",
          label: `Offer the ${item?.name}`,
          stake: "Give up the relic for all twelve names. No roll.",
        },
      ]
      break
    case 2:
      scene = `${proof ? "The recovered names drift like pollen over the garden wall." : "A sliver of broken glass reflects the minister’s unmistakable hand."} Both witnesses have come. ${ally.name} waits for you under a pear tree in flower.`
      dialogue = ferry
        ? "“No one ever stays once we reach dry land.” Ysra brushes a petal from your sleeve. “Would you?”"
        : "“I’ve calculated every tide this year.” Orren offers a gloved hand. “I have no idea what you’ll say next.”"
      choices = [
        { id: "dance", label: "Ask for a dance", stake: `Invite a courtship with ${ally.name}.` },
        { id: "pact", label: "Swear a witness pact", stake: "Earn an ally without romance." },
        {
          id: "defy",
          label: `Take ${rival.name}’s side`,
          stake: "Start a rivalry. Lose the joint petition.",
        },
      ]
      break
    case 3:
      scene = ferry
        ? "The quay has changed. Twelve empty berths bear little knots of white ribbon. The ferry returns without passengers, its bell muffled in a scarf."
        : "At the quay, the twelve are still waiting. Someone has chalked the minister’s name across the planks. The guards step aside at the sight of Orren."
      dialogue =
        bond === "defy"
          ? `${ally.name} turns away. “Tell the court yourself.” ${rival.name} brings you the evidence.`
          : bond === "dance"
            ? save.outing?.danced
              ? `${ally.name} brushes a last petal from your collar. “You kept the dance for me. Who gets to know about the register?”`
              : `${ally.name} catches your hand. “We still have that dance at dawn. First, who gets to know?”`
            : `${ally.name} holds up a matching thread. “Whatever you decide, we face them together.”`
      choices = [
        ...(canRestore
          ? [
              {
                id: "restore" as const,
                label: "Sign the joint petition",
                stake: "Use the names and your bond to restore all twelve.",
              },
            ]
          : []),
        {
          id: "publish",
          label: "Post the minister’s signature",
          stake: "Expose the forgery. Risk the ferry’s secret route.",
        },
        {
          id: "hide",
          label: "Hide the proof below the pier",
          stake: "Protect the crossing. Leave the minister in power.",
        },
      ]
      break
    case 4:
      scene =
        ending === "restore"
          ? "Twelve lamps go out in daylight, one for each person the city remembers again. Yours burns on."
          : ending === "publish"
            ? "A crowd reads the posted signature aloud. The customs house is empty. Across the channel, the palace lights a single window."
            : "The last lantern sinks out of sight. By sunrise the ferry is carrying people the law will never find."
      dialogue =
        (bond === "dance" ? `${ally.name} keeps the promise of a dance. ` : "") +
        "Under your door lies an invitation in salt-stiff paper. Seraphine DuMont wants to discuss the thirteenth name."
      choices = [
        {
          id: "bell",
          label: "Follow the bell below",
          stake: "Play a second chapter. Learn why your name is in the register.",
        },
        court,
      ]
      break
    default:
      scene = archive?.scene ?? bell.scene
      dialogue = archive?.dialogue ?? bell.dialogue
      if (step === 8)
        choices = [
          {
            id: "archive",
            label: "Take the tide stairs",
            stake: "Open the Salt Archive. Solve a seal puzzle and decide who keeps your name.",
          },
          court,
        ]
      else if (step === 11) {
        choices = [court]
        if (archive?.decision === "witness")
          choices.unshift({
            id: "loft",
            label: `Visit ${ally.name} above the archives`,
            stake: writKept
              ? "Find a way to release your witness with the mirror writ."
              : "Decide how to share a season of service.",
          })
      } else if (watch) {
        scene = evidence?.scene ?? watch.scene
        dialogue = evidence?.dialogue ?? watch.dialogue
        choices = lead ? (evidence ? [court] : [lead.option, court]) : watch.choices
      } else choices = archive?.choices ?? bell.choices
  }
  const complete = isTideComplete(save)
  const second = save.moves[4] === "bell"
  const spent = !heldRelic || (pledged && !heldSilver)
  return {
    step,
    scene,
    dialogue,
    choices: complete ? [] : choices,
    journal,
    witnessWatch: watch,
    quayHint: evidence ? evidence.record : lead?.hint,
    evidence,
    writKept,
    ally,
    rival,
    item,
    spent,
    itemNote:
      lens === "trade"
        ? "Offered to the lens"
        : save.moves[5] === "melt"
          ? "Melted for the silver clapper"
          : pledged && !heldSilver
            ? "Deposited at the hearing"
            : step <= 1
              ? item?.effect
              : !complete && step <= 5
                ? "Can be melted to recover the silver clapper."
                : !complete && step <= 10 && !heldSilver && !archive?.correct
                  ? "Can secure a hearing in the archive."
                  : "Kept as a memento.",
    archive,
    silverPledged: pledged && heldSilver,
    second,
    complete,
    silver: bell.silver,
    broken: save.moves[7] === "break",
    chapter: watch
      ? "The Witness Watch"
      : archive
        ? "The Salt Archive"
        : second
          ? "The Bell Below"
          : "Tideglass",
    progress:
      step === 4 || step === 8 || step === 11 || step === lastTideStep
        ? "Epilogue"
        : watch
          ? lead
            ? "A lead on the quay"
            : "A season of service"
          : archive
            ? `Watch ${step - 8} of 2`
            : second
              ? `Watch ${step - 4} of 3`
              : `Watch ${step + 1} of 4`,
    bonus,
    total: alignment.total,
    roll: step === 1 ? alignment : step === 5 ? bell.roll : undefined,
    proof,
    canRestore,
    tie: bell.tie,
    place: complete ? "The Sunken Court" : tidePlaces[step],
    watch: complete ? "Next night" : watches[step],
  }
}

export function moveTide(save: TideSave, action: string, roll: () => number): TideSave | undefined {
  if (isTideComplete(save)) return
  if (action.startsWith("@")) {
    const outing = takeOuting(save.outing, action, save.moves[2] === "dance", roll)
    return outing ? { ...save, outing } : undefined
  }
  if (save.outing && save.outing.at !== "story") return
  const choice = tideView(save).choices.find((option) => option.id === action)
  if (!choice) return
  return readTide({
    ...save,
    moves: [...save.moves, choice.id],
    ...(action === "align" ? { die: roll() } : {}),
    ...(action === "dive" ? { diveDie: roll() } : {}),
  })
}

// Authored openings for the composer. The player still controls submission.
export function courtThreads(save: TideSave): string[] {
  if (!isTideComplete(save)) return []
  const view = tideView(save)
  const name = view.ally.name
  const [, , bond, ending, , , answer, toll] = save.moves
  const threads = [
    toll === "break"
      ? "I ask Seraphine to fund lantern keepers now that the bell is silent."
      : toll === "sing"
        ? `I ask for safe passage back to the pier each winter to sing with ${name}.`
        : toll === "pay"
          ? "I show Seraphine the words of the song I lost. Why is the thirteenth line wet again?"
          : ending === "restore"
            ? "I ask Seraphine why my lamp still burns after the twelve got their names back."
            : ending === "publish"
              ? "I ask who took the minister’s place when the clerks fled."
              : "I listen for rumors that the minister knows about the hidden crossing.",
    answer === "solo"
      ? `I ask the ferryman if ${name} made it safely home.`
      : bond === "defy"
        ? answer === "share"
          ? `I write to ${name} to ask what our truce is worth at court.`
          : `I find out whose version of events ${name} gave the palace.`
        : bond === "dance"
          ? `I send ${name} a pressed pear blossom and ask for another dance.`
          : `I ask ${name} to stand with me and testify about the register.`,
  ]
  const lead = view.evidence?.draft ?? view.witnessWatch?.draft ?? view.archive?.draft
  if (lead) {
    threads.unshift(lead)
    if (view.archive?.decision === "witness") threads.pop()
  }
  if (view.writKept) threads.push("I show Seraphine the mirror writ and ask for a private reading.")
  else if (view.silver && !view.broken && !view.silverPledged)
    threads.push("I hold up the silver clapper and ask who cast it.")
  else if (!view.spent)
    threads.push(`I show the court jeweler my ${view.item?.name} and ask where it was made.`)
  if (save.outing?.date)
    threads.push(`I ask ${name} about the promise we made during our second dance in Moon Garden.`)
  if (save.outing?.trial?.foe === 0)
    threads.push("I hold the Starling charm to my ear. Can I hear Miri’s mirror from the court?")
  return threads
}

export function tideSummary(save: TideSave): string {
  const view = tideView(save)
  const thread = !view.complete
    ? `Open world. Follow the player's own words, including departures from the optional quest. ${view.step ? "Last quest checkpoint: " + placeLabel(view.place) + ". " : ""}Ysra Venn is 31, Orren Vale is 35, Miri is the adult keeper of the Lantern & Lark. Honor the current location and the conversation over the checkpoint. Do not force a menu choice. `
    : ""
  const verdict = view.witnessWatch?.decision ? view.journal[12] : view.journal[10]
  const archive = view.archive?.decision
    ? ` ${verdict}${view.writKept ? " Kept the mirror writ." : ""}`
    : ""
  const evidence = (view.evidence ? ` ${view.evidence.record}` : "") +
    (save.outing?.trial?.foe === 0 ? " Won the Starling charm from the Undertow in Miri’s bar, the Lantern & Lark." : "") +
    (save.outing?.date ? " " + dateMemory(view.ally.name, save.outing.date) :
      save.outing?.danced ? ` Shared a second dance with ${view.ally.name} in Moon Garden.` : "")
  if (view.step < 4) return thread + view.journal.slice(0, view.step).join(" ") + evidence
  return thread + `Harbor Docks: ${view.ally.name} (${view.ally.age}), ${view.tie}. ${view.journal[3]} ${view.spent ? "Spent" : "Kept"} the ${view.item?.name}.${view.second ? ` ${view.journal[7] ?? ""} ${view.silver && !view.broken && !view.silverPledged ? "Carries the silver clapper." : ""}` : ""}${archive}${evidence}`
}
