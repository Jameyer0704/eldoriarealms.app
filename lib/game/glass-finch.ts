import { finchVisit } from "./finch-visit"
import { harborAnswer } from "./harbor-draft"
import { harborConsequence } from "./harbor-consequence"
import type { TideSave } from "./tideglass"
import type { CourtRecord } from "./court-record"

function companionPlan(save: TideSave, name: string) {
  if (save.moves[6] === "solo")
    return {
      voice:
        "I’m staying on this shore. Enclosed is a folded chart. Hold it to the light and you’ll see where the ink runs thin.",
      method: `I hold ${name}’s chart to the light`,
      trace: "Two shores now exchange maps by post. Neither of you has to leave home.",
    }
  if (save.moves[2] === "dance")
    return {
      voice:
        "Try the turn we missed beneath the pears. Three steps, then a pause. I think the little thing is waiting for a partner.",
      method: `I offer ${name} the missing turn of our waltz`,
      trace: "Each year the dancers leave one bar of music empty for the finch.",
    }
  if (save.moves[2] === "defy")
    return {
      voice:
        "I say it echoes the last lie it heard. You say it sings the truth. Let’s each give it a different account.",
      method: `I test my account against ${name}’s`,
      trace: "The two versions stay side by side. Every new clerk must now read both.",
    }
  return {
    voice:
      "You know the words of our oath. Give it the first half. I’ll send the last line under seal.",
    method: `I pair my half of the oath with ${name}’s sealed line`,
    trace: "Two witness marks become the harbor’s new sign of safe passage.",
  }
}

// The route and bond come from the same completed voyage as the clock.
// Only the chosen path and whether the finch flew need additional storage.
export function glassFinch(save: TideSave, record: CourtRecord, name: string) {
  if (record.stage !== "spent" && record.stage !== "answered") return
  const stairs = record.route === "stairs"
  const plan = companionPlan(save, name)
  const options = stairs
    ? ([
        {
          id: "town",
          title: "Read the deeds aloud",
          cost: "The boat crews can reclaim their berths today. Their names enter the public record.",
          draft:
            "I wind the glass finch for the open hearing and ask it to read the missing deeds aloud.",
          result:
            "A roll of silver paper curls out of its beak. Six boats have been paying rent to a man who never owned the pier.",
          next: "Return the six berths",
          finish: "I carry the silver deeds to the quay and return the six berths to their crews.",
          ending:
            "The crews paint their names on six mooring posts. Rent collectors turn back at the first one.",
          landmark: "The free pier",
        },
        {
          id: "bond",
          title: "Seal the crews’ names",
          cost: "Each crew gets private proof of ownership. They must wait out a season of appeals.",
          draft: plan.method + " and ask the glass finch to stamp the six deeds in private.",
          result:
            "Six warm seals fall into your palm. Each bears the grain of a different deck plank. No names need to be read.",
          next: "Open a private claims desk",
          finish: "I take the six deck seals to the old net loft and open a private claims desk.",
          ending:
            "The net loft fills with quiet appointments. By winter all six crews hold their own deeds. " +
            plan.trace,
          landmark: "The net loft",
        },
      ] as const)
    : ([
        {
          id: "town",
          title: "Light the outer shoals",
          cost: "Guide every boat through the fog. The light will reveal the hidden landing to the harbor watch.",
          draft: "I wind the glass finch to carry the pear tree’s light out to the shoals.",
          result:
            "A bright line runs from the orchard to the reef. In the watch house, a cartographer puts a dot beside the pear tree.",
          next: "Raise a fog lantern",
          finish: "I fix the glass finch above the reef as a fog lantern for every boat.",
          ending:
            "Even in thick fog the fishing boats find their way in. A watchman visits the landing each dawn. The ferry still carries no register.",
          landmark: "The singing reef",
        },
        {
          id: "bond",
          title: "Teach it a private call",
          cost: "The landing stays secret. Only boats that know the call will find shelter in fog.",
          draft: plan.method + " and teach the glass finch a quiet call for the hidden landing.",
          result:
            "The bird answers with two low notes. A boat appears beneath the boughs while the watch house windows stay dark.",
          next: "Pass the call to the pilots",
          finish:
            "I pass the glass finch’s two notes to the night pilots and leave the pear tree dark.",
          ending:
            "The night pilots answer one another across the fog. The landing stays off the charts. " +
            plan.trace,
          landmark: "The pilots’ roost",
        },
      ] as const)
  const chosen = options.find((option) => option.id === record.finch?.path)
  return {
    name,
    place: stairs ? "Lantern Quay · Morning hearings" : "Moon Garden · Secret landing",
    opening: stairs
      ? "In the petition box, a glass finch beats against the lid. Its maker, Tavia Senn, hears six lost boat deeds rattling inside. “One winding,” she warns. “Do we let the whole court listen?”"
      : "Under the pear tree a glass finch shivers in its maker’s hands. Tavia Senn points to three boats circling in fog. “One winding. It can carry the light, or it can carry a tune.”",
    voice: plan.voice,
    options,
    chosen,
    delivered: !!record.finch?.delivered,
    visit: chosen && record.finch?.delivered ? finchVisit(record.route, chosen.id) : undefined,
    homecoming:
      chosen && record.finch?.delivered && record.finch.signal
        ? harborConsequence(chosen.id, record.finch.signal)
        : undefined,
  }
}

export type FinchQuest = NonNullable<ReturnType<typeof glassFinch>>

export function finchGuidance(quest: FinchQuest | undefined, action: string) {
  if (!quest) return ""
  const choice = quest.chosen ?? quest.options.find((option) => option.draft === action)
  if (!choice) return ""
  const finished = quest.delivered || (quest.chosen && action === choice.finish)
  const visit = quest.visit
  const answer = quest.delivered && !quest.homecoming && harborAnswer(choice.id, action)
  const harbor = quest.homecoming || (answer && harborConsequence(choice.id, answer))
  const followUp =
    visit && action === visit.question
      ? ` At ${choice.landmark}, ${visit.scene} ${visit.reveal} ${visit.speaker} said, “${visit.line}” Continue from the player’s question.`
      : ""
  return (
    " Glass finch at " +
    quest.place +
    ". Tavia Senn made the bird. " +
    (choice.id === "bond" ? quest.name + " offered this plan: " + quest.voice + " " : "") +
    (finished
      ? choice.ending + " The finch has flown. Keep the outcome on return."
      : choice.result + " Leave the final delivery to the player.") +
    " Do not offer another winding." +
    followUp +
    (harbor
      ? ` Harbor signal at ${harbor.place}. ${harbor.change} Keep this change on return. Leave the next action to the player.`
      : "")
  )
}
