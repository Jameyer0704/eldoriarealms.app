import { placeLabel } from "@/lib/game/place-label"
import { Check, ChevronDown, Compass, Diamond, Flag, MapPin } from "lucide-react"
import { lookupQuest } from "@/lib/content/quests"
import type { JournalQuest } from "@/lib/game/adventure-journal"
import { harborDate } from "@/lib/game/harbor-date"
import { activeTrial, charm, ward } from "@/lib/game/harbor-outing"
import type { StoryMemory, StoryMemoryQuestObjective } from "@/lib/game/story-memory"
import { tideView, type TideSave } from "@/lib/game/tideglass"
import { stops } from "@/lib/game/world-view"
import { WorldItem } from "./world-props"
import styles from "./quest-path.module.css"

type Path = {
  id: string
  title: string
  kind: string
  complete: boolean
  objectives: StoryMemoryQuestObjective[]
  reward?: string
  hint?: string
}

// Library pins and narrated quests have separate progress records. Never
// apply a catalog mark to a different quest that happens to reuse its ID.
function paths(memory: StoryMemory, quests: JournalQuest[]) {
  const pinId = memory.trackedQuestId ?? memory.activeQuestId
  const pinned = pinId && lookupQuest(pinId)
  const pinnedQuest = pinId ? memory.quests?.find((quest) => quest.id === pinId) : undefined
  const result: Path[] = []
  if (pinned) {
    const done = new Set(memory.doneObjectiveIds)
    const objectives = pinned.objectives.map((o) => ({ ...o, done: done.has(o.id) }))
    result.push({
      id: pinned.id,
      title: pinned.name,
      kind: "Pinned quest",
      complete: objectives.every((o) => o.done),
      objectives,
      hint: pinned.sensory,
    })
  } else if (pinnedQuest) {
    result.push({
      id: pinnedQuest.id,
      title: pinnedQuest.title,
      kind: "Pinned quest",
      complete: pinnedQuest.status === "complete",
      objectives: pinnedQuest.objectives ?? [],
      reward: typeof pinnedQuest.reward === "string" ? pinnedQuest.reward.trim() : undefined,
    })
  }
  const seen = new Set(result.map((route) => route.id))
  const addQuest = (quest: {
    id: string
    title: string
    kind: string
    status: string
    objectives?: StoryMemoryQuestObjective[]
    reward?: string
  }) => {
    if (seen.has(quest.id)) return
    if (quest.status !== "active" && quest.status !== "complete") return
    seen.add(quest.id)
    const source = memory.quests?.find((q) => q.id === quest.id && q.status === quest.status)
    result.push({
      id: quest.id,
      title: quest.title,
      kind: quest.kind === "main" ? "Main quest" : "Side quest",
      complete: quest.status === "complete",
      objectives: source?.objectives ?? quest.objectives ?? [],
      reward:
        typeof source?.reward === "string"
          ? source.reward.trim()
          : typeof quest.reward === "string"
            ? quest.reward.trim()
            : undefined,
    })
  }
  for (const quest of quests) {
    if (pinned && pinned.id === quest.id) continue
    addQuest(quest)
  }
  for (const quest of memory.quests ?? []) {
    if (pinned && pinned.id === quest.id) continue
    addQuest(quest)
  }
  return result.sort((a, b) => Number(a.complete) - Number(b.complete))
}

function Route({ route, primary }: { route: Path; primary: boolean }) {
  const { objectives, complete } = route
  const done = objectives.filter((o) => o.done).length
  const next = complete ? -1 : objectives.findIndex((o) => !o.done)
  return (
    <details className={styles.route} open={primary}>
      <summary>
        <span>
          <small>
            {route.kind} · {complete ? "Complete" : "Active"}
          </small>
          <strong>{route.title}</strong>
          {objectives.length > 0 && (
            <span className={styles.count}>
              {done} of {objectives.length} done
            </span>
          )}
        </span>
        <ChevronDown size={18} aria-hidden />
      </summary>
      {route.hint && <p className={styles.hint}>{route.hint}</p>}
      {objectives.length ? (
        <ol className={styles.path}>
          {objectives.map((goal, index) => {
            const current = index === next
            const Icon = goal.done ? Check : current ? Compass : Diamond
            return (
              <li
                key={goal.id + "-" + index}
                data-done={goal.done}
                aria-current={current ? "step" : undefined}
              >
                <i>
                  <Icon size={current ? 19 : 14} aria-hidden />
                </i>
                <div>
                  {current ? (
                    <b>Next</b>
                  ) : goal.done ? (
                    <span className="sr-only">Done </span>
                  ) : null}
                  {goal.text}
                </div>
              </li>
            )
          })}
        </ol>
      ) : (
        <p className={styles.hint}>
          {complete ? "No steps were recorded." : "The story will name the next step."}
        </p>
      )}
      {!complete && done > 0 && next === -1 && (
        <p className={styles.hint}>
          All recorded steps are done. The story hasn’t closed this quest yet.
        </p>
      )}
      {route.reward && (
        <p className={styles.reward}>
          <Flag size={15} aria-hidden />
          <span>Reward · {route.reward}</span>
        </p>
      )}
    </details>
  )
}

export function QuestPath({
  memory,
  quests,
}: {
  memory: StoryMemory | null
  quests: JournalQuest[]
}) {
  const routes = memory ? paths(memory, quests) : []
  const last = memory?.lastChoice
  if (!routes.length && !memory?.tideglass) {
    return (
      <p className={styles.hint}>
        No quests yet. Follow a lead and one will find you.
      </p>
    )
  }
  return (
    <div className={styles.book}>
      {routes.map((route, index) => (
        <Route route={route} key={route.id} primary={index === 0 && !route.complete} />
      ))}
      {last && (
        <p className={styles.last}>
          <b>Your last choice · {last.stake}</b>
          {last.text}
        </p>
      )}
      {memory?.tideglass && <HarborTrail save={memory.tideglass} />}
    </div>
  )
}

function harborHint(save: TideSave, name: string) {
  const trip = save.outing
  if (!trip) return
  const { at, trial, danced, met } = trip
  if (activeTrial(trip)) {
    return "Cast spark for a stronger hit or raise a ward to protect your light. Leaving resets the duel."
  }
  if (at === "tavern") {
    if (trial?.foe === 0) return "Follow the starling to Moon Garden."
    if (trial?.light === 0)
      return "Relight the lantern for another round. Only your candles are at stake."
    return met
      ? "Challenge the Undertow to free the glass bird."
      : "Talk to Miri about the bird in the mirror."
  }
  if (save.moves[2] === "dance" && !danced) {
    return at === "garden"
      ? `Take the offered hand to dance with ${name}.`
      : `Visit Moon Garden for another dance with ${name}.`
  }
  if (save.moves[2] === "dance" && danced && !trip.date) {
    return at === "garden"
      ? `Choose a promise with ${name}, or return to your story.`
      : `Return to Moon Garden to answer ${name}’s question.`
  }
  if (trial?.foe !== 0) {
    return met
      ? "Go to the bar to challenge the Undertow."
      : "Go to the bar and ask Miri about the singing mirror."
  }
}

// The current outing is optional. Keep its receipts even after the player
// returns to the main story, without suggesting a closed visit at court.
export function HarborTrail({ save }: { save: TideSave }) {
  const trip = save.outing
  if (!trip) return null
  const view = tideView(save)
  const won = trip.trial?.foe === 0
  const secondDance = trip.danced && save.moves[2] === "dance"
  const promise =
    secondDance && trip.date ? harborDate(view.ally.name)?.choices[trip.date] : undefined
  const hint = !view.complete && harborHint(save, view.ally.name)
  if (trip.at === "story" && !hint && !won && !secondDance && !trip.met) return null
  return (
    <section aria-label="Harbor walks" className={styles.harbor}>
      <div className={styles.heading}>
        <WorldItem
          name={promise?.item ?? (won ? charm : secondDance ? "Pear blossom" : "lantern")}
          size={36}
        />
        <div>
          <small>Harbor walks</small>
          <strong>
            {trip.at === "story"
              ? "Back from the harbor"
              : placeLabel(stops[trip.at === "garden" && promise ? promise.place : trip.at])}
          </strong>
        </div>
      </div>
      {trip.trial && activeTrial(trip) && (
        <div className={styles.lights}>
          Your light {trip.trial.light}/5 · {ward} {trip.trial.foe}/8
        </div>
      )}
      {hint && (
        <div className={styles.next}>
          <b>Next</b>
          {hint}
        </div>
      )}
      {(trip.met || won || secondDance) && (
        <ul className={styles.path}>
          {trip.met && (
            <li data-done="true">
              <i>
                <Check size={14} aria-hidden />
              </i>
              Miri showed you the mirror at the Lantern &amp; Lark.
            </li>
          )}
          {won && (
            <li data-done="true">
              <i>
                <Check size={14} aria-hidden />
              </i>
              {charm} · Won the lantern duel
            </li>
          )}
          {secondDance && (
            <li data-done="true">
              <i>
                <Check size={14} aria-hidden />
              </i>
              Pear blossom · A second dance with {view.ally.name}
            </li>
          )}
          {promise && (
            <li data-done="true">
              <i>
                <Check size={14} aria-hidden />
              </i>
              <div>
                <b>{promise.item}</b>
                {promise.memory}
              </div>
            </li>
          )}
        </ul>
      )}
      {trip.at !== "story" && (
        <div className={styles.waiting}>
          <MapPin size={16} aria-hidden />
          Quest waiting at {placeLabel(view.place)}
        </div>
      )}
    </section>
  )
}
