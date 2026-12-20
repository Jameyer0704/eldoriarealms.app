import { useRef, useState } from "react"
import { Sailboat, Star, Waves } from "lucide-react"
import { harborSignal, shutters, type Shutter } from "@/lib/game/harbor-signal"
import type { FinchPath, MarketChoice } from "@/lib/game/night-market"

const marks = { Boat: Sailboat, Star, Wave: Waves }
type SignalProps = {
  path: FinchPath
  choice: MarketChoice
  onSolved?: (solved: boolean) => void
}

// Each clue gets a fresh lantern. This scene never advances the saved turn.
export function HarborSignal(props: SignalProps) {
  return <SignalLamp key={props.path + props.choice} {...props} />
}

function SignalLamp({ path, choice, onSolved }: SignalProps) {
  const { clue, order, reply } = harborSignal(path, choice)
  const first = useRef<HTMLButtonElement>(null)
  const [lit, setLit] = useState(0)
  const [miss, setMiss] = useState<Shutter>()
  const complete = lit === order.length

  function flash(mark: Shutter) {
    if (complete) return
    if (mark !== order[lit]) {
      setMiss(mark)
      return
    }
    setMiss(undefined)
    setLit(lit + 1)
    if (lit + 1 === order.length) onSolved?.(true)
  }

  return (
    <details className="rounded-xl border border-teal-200/30 bg-teal-950/30">
      <summary className="min-h-12 cursor-pointer rounded-xl px-3 py-2 focus-visible:outline-2">
        <strong>Light the harbor signal</strong>
      </summary>
      <section aria-label="Harbor signal" className="grid min-w-0 gap-3 px-2 pb-3">
        <small>
          {path === "town" ? "Quay beacon" : "Mirror lantern"} · Flash the three signs in order.
          Free to retry.
        </small>
        <p>{clue}</p>
        <div className="grid grid-cols-3 gap-1.5" role="group" aria-label="Lantern shutters">
          {shutters.map((mark) => {
            const Icon = marks[mark]
            return (
              <button
                key={mark}
                data-reply={mark}
                ref={mark === shutters[0] ? first : undefined}
                type="button"
                aria-disabled={complete}
                className="grid min-h-12 min-w-0 justify-items-center rounded-xl border py-3 text-sm focus-visible:outline-2 aria-disabled:cursor-default"
                style={{ paddingInline: 2 }}
                onClick={() => flash(mark)}
              >
                <Icon size={20} aria-hidden className="text-amber-200" />
                {mark}
              </button>
            )
          })}
        </div>
        <div aria-live="polite" aria-atomic="true">
          <small>
            {complete ? "Signal received" : `${lit} of 3 lit`}
            {lit > 0 && " · " + order.slice(0, lit).join(" → ")}
          </small>
          {miss && (
            <p>
              {miss} stays dark. Try again. Look for the {order[lit].toLowerCase()} next.
            </p>
          )}
          {complete && <p>{reply}</p>}
        </div>
        {complete && (
          <button
            type="button"
            className="min-h-12 rounded-xl border px-3 focus-visible:outline-2"
            data-reply=""
            onClick={() => {
              setLit(0)
              onSolved?.(false)
              first.current?.focus()
            }}
          >
            Play again
          </button>
        )}
      </section>
    </details>
  )
}
