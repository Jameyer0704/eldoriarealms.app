"use client"
// PROVISIONAL (Wren, pending Jaden)
import { useEffect, useState } from "react"
import {
  OFFERED_JOURNAL_LINE,
  answerHook,
  arriveAtDocks,
  beginTurn1,
  hookFerryOffer,
  currentView,
  questRow,
  readHookState,
  requestHookFerryAgain,
  seededStart,
  tryTravel,
  DOCKS,
  LANTERN_BRIDGE,
  type HookChoiceId,
} from "@/lib/game/hook/first-turn-hook"

const KEY = "wren-hook-proto-save"

type StartOpt = "seeded" | "harbor" | "rivervale" | "harbor-non-docks" | "docks"

function newGame(opt: StartOpt, seed: number): Record<string, unknown> {
  let locationId: string
  let tile: { regionId: string; tileX: number; tileY: number } | null = null
  if (opt === "harbor-non-docks") locationId = "loc-salt-market"
  else if (opt === "docks") locationId = DOCKS
  else {
    const s = seededStart(seed, opt === "harbor" ? "harbor_estuary" : opt === "rivervale" ? "rivervale" : undefined)
    locationId = s.locationId
    tile = { regionId: s.regionId, tileX: s.tileX, tileY: s.tileY }
  }
  return beginTurn1({ questFlags: [], world: { currentLocationId: locationId } }, { locationId, tile }).memory
}

export function HookProtoClient() {
  const [memory, setMemory] = useState<Record<string, unknown> | null>(null)
  const [seed, setSeed] = useState(7)
  const [notice, setNotice] = useState("")
  const [loadedFromSave, setLoadedFromSave] = useState(false)

  useEffect(() => {
    const saved = window.localStorage.getItem(KEY)
    if (saved) {
      setMemory(JSON.parse(saved))
      setLoadedFromSave(true)
    }
  }, [])

  const save = (m: Record<string, unknown>) => {
    window.localStorage.setItem(KEY, JSON.stringify(m))
    setMemory(m)
  }

  const start = (opt: StartOpt) => {
    setNotice("")
    setLoadedFromSave(false)
    save(newGame(opt, seed))
  }

  const view = memory ? currentView(memory) : null
  const st = memory ? readHookState(memory) : null
  const row = memory ? questRow(memory) : null

  const choose = (id: HookChoiceId) => {
    if (!memory) return
    const r = answerHook(memory, id)
    setNotice(r.ok ? "" : "Refused: " + r.reason)
    if (r.ok) save(r.memory)
  }

  return (
    <main style={{ maxWidth: 760, margin: "24px auto", fontFamily: "Georgia, serif", padding: 16 }} data-testid="hook-proto">
      <h1>Eldoria turn-1 hook prototype (PROVISIONAL, local only)</h1>
      <p>
        Seed{" "}
        <input
          data-testid="seed"
          type="number"
          value={seed}
          onChange={(e) => setSeed(Number(e.target.value) >>> 0)}
          style={{ width: 80 }}
        />
      </p>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <button data-testid="start-seeded" onClick={() => start("seeded")}>New game: seeded start (Harbor + Rivervale pool)</button>
        <button data-testid="start-harbor" onClick={() => start("harbor")}>New game: seeded Harbor start</button>
        <button data-testid="start-rivervale" onClick={() => start("rivervale")}>New game: seeded Rivervale start</button>
        <button data-testid="start-harbor-non-docks" onClick={() => start("harbor-non-docks")}>New game: Harbor non-Docks (loc-salt-market, test coverage only: no live start reaches it)</button>
        <button data-testid="start-docks" onClick={() => start("docks")}>New game: Docks start</button>
        <button
          data-testid="reload"
          onClick={() => {
            const saved = window.localStorage.getItem(KEY)
            window.location.reload()
            if (saved) window.localStorage.setItem(KEY, saved)
          }}
        >
          Reload page
        </button>
      </div>

      {loadedFromSave && <p data-testid="restored">Restored from saved state after reload.</p>}

      {view && st && (
        <section style={{ marginTop: 16 }}>
          <p data-testid="status">
            Start: {st.startLocationId} ({st.startKind})
            {st.tile ? " tile " + st.tile.regionId + " " + st.tile.tileX + "," + st.tile.tileY : ""} · Now:{" "}
            {st.currentLocationId} · Hook presented on turn 1: {String(st.shown)} · Hook choices pending: {String(view.hookShown)} · Answered: {String(st.answered)} · Ferry used:{" "}
            {String(st.ferryUsed)} · Ferry offered: {String(hookFerryOffer(memory).offered)}
          </p>
          <p data-testid="quest">
            Quest q-harbor-names-that-fade: {row ? row.status : "none"}
            {row && row.currentStepIds.length ? " @ " + row.currentStepIds.join(",") : ""}
            {row?.status === "available" ? " · Journal: " + OFFERED_JOURNAL_LINE : ""}
          </p>
          <div data-testid="story">
            {view.lines.map((l, i) => (
              <p key={i}>{l}</p>
            ))}
          </div>
          {view.hookShown && (
            <div data-testid="choices">
              {view.choices.map((c, i) => (
                <button key={c.id} data-testid={"choice-" + c.id} onClick={() => choose(c.id)} style={{ display: "block", margin: 6 }}>
                  {i + 1}. {c.tone}: {c.text}
                </button>
              ))}
            </div>
          )}
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
            <button
              data-testid="ferry-again"
              onClick={() => {
                const r = requestHookFerryAgain(memory)
                setNotice(r.ok ? "Ferry rode: " + r.lines.join(" ") : "Refused: " + r.reason)
                if (r.ok) save(r.memory)
              }}
            >
              Ask the Rivervale ferryman for the hook ferry
            </button>
            <button
              data-testid="travel-g1-to-rivervale"
              onClick={() => {
                const r = tryTravel(memory, DOCKS, LANTERN_BRIDGE)
                setNotice(r.ok ? "Travel allowed" : "Refused: " + r.reason)
              }}
            >
              Try Harbor Docks → Lantern Bridge (G1)
            </button>
            <button
              data-testid="travel-g1-to-docks"
              onClick={() => {
                const r = tryTravel(memory, LANTERN_BRIDGE, DOCKS)
                setNotice(r.ok ? "Travel allowed" : "Refused: " + r.reason)
              }}
            >
              Try Lantern Bridge → Harbor Docks (G1)
            </button>
            <button
              data-testid="go-docks-later"
              onClick={() => {
                const r = arriveAtDocks(memory)
                setNotice(r.ok ? "" : "Refused: " + r.reason)
                if (r.ok) save(r.memory)
              }}
            >
              Go to the Harbor Docks later
            </button>
          </div>
          {notice && <p data-testid="notice">{notice}</p>}
        </section>
      )}
    </main>
  )
}
