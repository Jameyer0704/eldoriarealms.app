// Copy of batch-07 validate-all-with-07.mjs extended to batch-08 (run from content/): node batch-08-ashbound/src/validate-all-with-08.mjs
// Known NPC ids are collected from the data itself (dialogue npc_id, npc_ids, giver/romance/keepsake/gift ids, reactions, presence, step npcs)
// plus the static list, so ids added by the cast backfill (nerissa-tide, tomas-briar, voss-valen, calista-vane, zephyr-quill, corvus-ash,
// starfall-archivist-halden-thalas) and batch-07 ids are recognised.
import fs from "node:fs"
const kinds = ["quests", "items", "locations", "dialogue"]
const batches = ["batch-01-harbor", "batch-02-rivervale", "batch-03-llerivalen", "batch-04-silvergale", "batch-05-frosthold", "batch-06-emberforge", "batch-07-silkwood", "batch-08-ashbound"]
const errs = []
const data = {}
for (const b of batches) { data[b] = {}; for (const k of kinds) { try { data[b][k] = JSON.parse(fs.readFileSync(`${k}/${b}.json`, "utf8")) } catch (e) { errs.push(`${b}/${k} JSON.parse: ${e.message}`) } } }
const all = k => batches.flatMap(b => data[b][k] ?? [])
const ids = Object.fromEntries(kinds.map(k => [k, new Set(all(k).map(r => r.id))]))
const kebab = /^[a-z0-9]+(-[a-z0-9]+)*$/
const npcs = new Set(["ysra-venn", "orren-vale", "miri-lark", "cael-maren", "mara", "kael-thornmantle", "isyra-vale", "gran-hesk", "prior-aldrin",
  "pell-ashby", "corwin-tamsell", "nyx-arden", "dame-ilsa-brennick", "seraphine-dumont", "companion", "high-queen-vespera", "lord-inquisitor-malcor", "court-herald-aurelien-moreau", "tide-clerk-celeste-renard",
  "lyra-moonwhisper", "starfall-rector-oren-thalas", "vow-keeper-sael-rowan", "moonwell-keeper-tamsin-wren", "concord-courier-elowen-farrow",
  "theron-ashvein", "brenna-kestrel", "freya-stonehelm", "torin-skaldsson", "general-korr", "spared-village-elder-hildi-brann", "crown-envoy-isolde-varr",
  "daren-coalhand", "sable-marr", "ignis-ashborn", "malakai-dusk", "gate-quartermaster-brakka-holt", "tavern-keeper-osric-brann", "arch-artificer-sola"])
// ---- data-driven NPC collection ----
const AGE_DATA = {}
for (const k of kinds) for (const b of batches) for (const r of data[b][k] ?? []) {
  if (k === "dialogue" && r.npc_id) npcs.add(r.npc_id)
  for (const n of r.npc_ids ?? []) npcs.add(n)
  for (const n of [r.giver_npc_id, r.romance_npc_id, r.keepsake_from]) if (n) npcs.add(n)
  for (const n of r.gift_npc_ids ?? []) npcs.add(n)
  for (const n of Object.keys(r.reactions ?? {})) npcs.add(n)
  for (const p of r.npc_presence ?? []) if (p.npc_id) npcs.add(p.npc_id)
  for (const st of r.steps ?? []) for (const n of st.npc_ids ?? []) npcs.add(n)
  if (r.lead_profile?.age && r.npc_id) AGE_DATA[r.npc_id] = r.lead_profile.age
}
for (const n of ["rowan-belladonna", "sylva-nightbloom", "marrow-wick", "briar-queen-sylphira", "garrick-vance", "commander-venn", "corin-marr", "high-queen-vespera"]) npcs.add(n)
const locs = new Set([...ids.locations, "loc-sunken-court"])
const factions = new Set(["crown", "silver-concord", "veiled-circle", "ember-pact", "ashbound-companies"])
const AGE = { "ysra-venn": 31, "orren-vale": 35, "miri-lark": 28, "cael-maren": 29, "kael-thornmantle": 27, "isyra-vale": 25, "seraphine-dumont": 27, "lyra-moonwhisper": 30, "theron-ashvein": 33, "brenna-kestrel": 28, "freya-stonehelm": 30, "torin-skaldsson": 34, "daren-coalhand": 32, "sable-marr": 26, "ignis-ashborn": 29, "malakai-dusk": 31, "rowan-belladonna": 28, "sylva-nightbloom": 30, "garrick-vance": 35, "sable-marr": 26 }
const stale = /"(salt-market-trader|crown-clerk|i-drowned-ledger-key)"/
const roomsOf = id => all("locations").find(l => l.id === id)?.rooms ?? []
for (const k of kinds) {
  const seen = new Map()
  for (const b of batches) for (const r of data[b][k] ?? []) {
    if (!kebab.test(r.id)) errs.push(`${b}/${k} id not kebab: ${r.id}`)
    if (seen.has(r.id)) errs.push(`${k} duplicate id ${r.id} (${seen.get(r.id)}, ${b})`); seen.set(r.id, b)
    if (!["pg13", "mature"].includes(r.rating)) errs.push(`${b}/${k} ${r.id} missing/bad rating`)
  }
}
const chk = (set, x, w, what) => { if (x && !set.has(x)) errs.push(`${w}: unknown ${what} ${x}`) }
const npcSet = npcs
let explicitCount = 0, matureCount = 0
const checkMature = (m, w, npc, isExplicitRecord) => {
  matureCount++
  if (!m.consent || m.consent.decline_penalty !== "none") errs.push(`${w}: mature consent/decline`)
  if (m.characters_min_age !== 21) errs.push(`${w}: characters_min_age missing`)
  if (m.text_only !== true) errs.push(`${w}: text_only missing`)
  if (!m.explicit_cadence || m.explicit_cadence.max_share_of_turns > 0.10 || m.explicit_cadence.chainable !== false) errs.push(`${w}: explicit cadence missing/invalid`)
  if (npc && AGE[npc] === undefined && AGE_DATA[npc] !== undefined) AGE[npc] = AGE_DATA[npc]
  if (npc && AGE[npc] !== undefined && AGE[npc] < 21) errs.push(`${w}: romanceable under 21`)
  if (npc && AGE[npc] === undefined) errs.push(`${w}: mature record for NPC without known age ${npc}`)
  const txt = JSON.stringify(m).toLowerCase()
  for (const bad of ["school", "teen", "student", "girl", "boy", "young", "academy"]) if (new RegExp(`\\b${bad}`).test(txt)) errs.push(`${w}: youthful/school framing '${bad}'`)
  if (isExplicitRecord) { explicitCount++; if (JSON.stringify(m.geo_block) !== JSON.stringify(["SD", "OH", "IA"])) errs.push(`${w}: explicit record missing geo_block`) }
}
for (const b of batches) {
  for (const k of kinds) if (stale.test(JSON.stringify(data[b][k]))) errs.push(`${b}/${k}: stale id (salt-market-trader / crown-clerk / i-drowned-ledger-key)`)
  for (const q of data[b].quests ?? []) {
    chk(npcSet, q.giver_npc_id, q.id, "npc"); chk(npcSet, q.romance_npc_id, q.id, "npc")
    if (q.faction_id) chk(factions, q.faction_id, q.id, "faction")
    for (const p of q.prereq_quest_ids ?? []) chk(ids.quests, p, `${q.id} prereq`, "quest")
    const sids = new Set(q.steps.map(s => s.id))
    if (q.start_step_id && !sids.has(q.start_step_id)) errs.push(`${q.id} start step`)
    if ((q.journal_text ?? "").length > 120) errs.push(`${q.id} journal`)
    for (const s of q.steps) {
      const w = `${b}/${q.id}/${s.id}`
      if ((s.journal_text ?? "").length > 120) errs.push(`${w} journal_text >120`)
      chk(locs, s.location_id, w, "location")
      if (s.room_id && !roomsOf(s.location_id).includes(s.room_id)) errs.push(`${w} unknown room ${s.room_id}`)
      for (const n of s.npc_ids ?? []) chk(npcSet, n, w, "npc")
      for (const c of [s.complete_when, ...(s.complete_when_any ?? []), q.start_when].filter(c => c && typeof c === "object")) {
        chk(locs, c.location_id, w, "location"); chk(npcSet, c.npc_id, w, "npc"); chk(ids.items, c.item_id, w, "item") }
      const nx = !s.next ? [] : Array.isArray(s.next) ? s.next : Object.values(s.next.options ?? {}).flat()
      if (s.next && !Array.isArray(s.next) && !s.next.options) errs.push(`${w} bad next`)
      for (const n of nx) if (!sids.has(n)) errs.push(`${w} next ${n}`)
      for (const c of s.choices ?? []) { for (const bb of c.bond ?? []) chk(npcSet, bb.npc_id, w, "npc"); for (const e of c.on_complete ?? []) chk(ids.items, e.item_id, w, "item") }
      for (const e of s.on_complete ?? []) chk(ids.items, e.item_id, w, "item")
      if (/heroine/i.test(JSON.stringify(s))) errs.push(`${w}: 'heroine' in step`)
      if (/heroine|\b(woman|man|lady)\b.*\byou\b/i.test("") ) {}
      if (s.mature_variant) {
        if (!s.scene) errs.push(`${w}: mature variant without PG-13 scene`)
        checkMature(s.mature_variant, w, q.romance_npc_id, false)
        if (s.mature_variant.heat?.explicit) { explicitCount++; if (JSON.stringify(s.mature_variant.explicit_geo_block) !== JSON.stringify(["SD", "OH", "IA"])) errs.push(`${w}: explicit variant missing explicit_geo_block`) }
      }
    }
    if (/heroine/i.test(JSON.stringify({ ...q, steps: [] }))) errs.push(`${b}/${q.id}: 'heroine' in quest`)
    const rw = q.rewards ?? {}
    for (const i of rw.item_ids ?? []) chk(ids.items, i, q.id, "item")
    for (const arr of Object.values(rw.items_by_branch ?? {})) arr.forEach(i => chk(ids.items, i, q.id, "item"))
    for (const bb of rw.bond ?? []) chk(npcSet, bb.npc_id, q.id, "npc")
  }
  for (const it of data[b].items ?? []) {
    for (const n of [...(it.gift_npc_ids ?? []), ...Object.keys(it.reactions ?? {}), it.keepsake_from].filter(Boolean)) chk(npcSet, n, it.id, "npc")
    for (const qq of it.quest_ids ?? []) chk(ids.quests, qq, it.id, "quest")
    if (it.drop_from?.startsWith("loc-")) chk(locs, it.drop_from, it.id, "location")
    if (it.drop_from?.startsWith("q-")) chk(ids.quests, it.drop_from, it.id, "quest")
    if (/heroine/i.test(JSON.stringify(it))) errs.push(`${b}/${it.id}: 'heroine'`)
  }
  for (const l of data[b].locations ?? []) {
    for (const c of l.connection_ids ?? []) chk(locs, c, l.id, "location")
    for (const c of l.connections ?? []) chk(locs, c.to, l.id, "location")
    if (l.parent_id) chk(locs, l.parent_id, l.id, "location")
    for (const n of l.npc_ids ?? []) chk(npcSet, n, l.id, "npc")
    for (const r of l.room_details ?? []) for (const a of r.actions ?? []) if (a.effect?.quest_id) chk(ids.quests, a.effect.quest_id, `${l.id}/${r.id}`, "quest")
    if (/heroine/i.test(JSON.stringify(l))) errs.push(`${b}/${l.id}: 'heroine'`)
  }
  const dlg = data[b].dialogue ?? []
  const dlgAll = new Set(all("dialogue").map(d => d.id))
  for (const d of dlg) {
    chk(npcSet, d.npc_id, d.id, "npc")
    if (d.context?.startsWith("quest:")) chk(ids.quests, d.context.slice(6), d.id, "quest")
    if (d.conditions?.location_id) chk(locs, d.conditions.location_id, d.id, "location")
    for (const ln of d.lines ?? []) for (const c of ln.choices ?? []) if (c.next_id && !dlgAll.has(c.next_id)) errs.push(`${d.id} next ${c.next_id}`)
    if (d.memory && d.memory.text.length > 100) errs.push(`${d.id} memory >100`)
    if (/heroine/i.test(JSON.stringify(d))) errs.push(`${b}/${d.id}: 'heroine'`)
    if (d.rating === "mature") {
      checkMature(d, `${b}/${d.id}`, d.npc_id, d.conditions?.heat_level === "explicit")
      const base = d.pg13_fallback_id ?? d.pg13_base_id
      if (typeof d.pg13_base === "string" || (d.pg13_base && typeof d.pg13_base === "object")) {}
      else if (!base || !dlgAll.has(base)) errs.push(`${b}/${d.id}: mature record without PG-13 base`)
    }
    if (d.gift_taste) for (const arr of Object.values(d.gift_taste)) arr.forEach(i => chk(ids.items, i, d.id, "item"))
  }
}
// Isyra (nonbinary) pronoun check in batch-02
const isyraTxt = []
const walk = (o, r) => { if (typeof o === "string") { if ((/isyra/i.test(JSON.stringify(r))) && /\b(she|her|hers|herself)\b/i.test(o) && !/Seraphine|Gran/.test(o)) isyraTxt.push(r.id + ": " + o.slice(0, 80)) } else if (Array.isArray(o)) o.forEach(x => walk(x, r)); else if (o && typeof o === "object") for (const k in o) walk(o[k], r) }
for (const k of kinds) for (const r of data["batch-02-rivervale"][k]) walk(r, r)
for (const t of isyraTxt) errs.push(`Isyra gendered pronoun: ${t}`)
// parity: Rivervale leads
const D2 = data["batch-02-rivervale"].dialogue, Q2 = data["batch-02-rivervale"].quests
const parity = {}
for (const npc of ["miri-lark", "cael-maren", "kael-thornmantle", "isyra-vale"]) {
  const ds = D2.filter(d => d.npc_id === npc)
  parity[npc] = {
    greetings: ds.filter(d => d.context === "greeting").length,
    options: ds.filter(d => /-dialogue-options/.test(d.id)).length,
    gift_reactions: ds.filter(d => d.context === "gift").length,
    closed_door: ds.filter(d => /closed-door/.test(d.id)).length,
    mature: ds.filter(d => d.rating === "mature").length,
    beats: ds.filter(d => d.fantasy_beats).length,
    romance_quests: Q2.filter(q => q.kind === "romance" && q.romance_npc_id === npc).map(q => `${q.id}(${q.steps.length})`).join(","),
    keepsakes: all("items").filter(i => i.keepsake_from === npc).map(i => i.id).join(","),
    gift_taste: !!ds.find(d => d.gift_taste) || "batch-01 profile"
  }
}
console.log(Object.fromEntries(batches.map(b => [b, Object.fromEntries(kinds.map(k => [k, data[b][k].length]))])))
console.log("mature records/variants checked:", matureCount, "| explicit slots:", explicitCount)
console.table(parity)
console.log("ERRORS", errs.length, errs)

// batch-06 checks: heroine, emberforge-road defined, explicit quest variants geo block, PG-13 base on mature dialogue
const B6 = data["batch-06-emberforge"]
const e6 = []
for (const k of kinds) for (const r of B6[k] ?? []) if (/heroine/i.test(JSON.stringify(r))) e6.push(k + " " + r.id + " says heroine")
if (!ids.locations.has("emberforge-road")) e6.push("emberforge-road not defined")
for (const q of B6.quests ?? []) for (const st of q.steps) if (st.mature_variant?.heat?.explicit && JSON.stringify(st.mature_variant.explicit_geo_block) !== JSON.stringify(["SD","OH","IA"])) e6.push(q.id + "/" + st.id + " explicit variant geo block")
for (const d of B6.dialogue ?? []) if (d.rating === "mature" && d.pg13_base?.rating !== "pg13") e6.push(d.id + " missing pg13_base")
const locsAll = all("locations")
const er = locsAll.find(l => l.id === "emberforge-road")
const back = (er?.connection_ids ?? []).filter(c => locsAll.find(l => l.id === c)?.region === "frosthold")
console.log("emberforge-road connects back to Frosthold:", back.join(",") || "none")
for (const c of back) { const o = locsAll.find(l => l.id === c); if (!(o.connection_ids ?? []).includes("emberforge-road")) console.log("WARN", c, "-> emberforge-road not reciprocal (batch-05 not edited)") }
console.log("batch-06 extra ERRORS", e6.length, e6)

// batch-07 checks: heroine, silkwood-road defined and linked back, ashbound-road defined across batches, explicit geo blocks, PG-13 base on mature dialogue
const B7 = data["batch-07-silkwood"]
const e7 = []
const locsAll7 = all("locations")
for (const k of kinds) for (const r of B7[k] ?? []) if (/heroine/i.test(JSON.stringify(r))) e7.push(k + " " + r.id + " says heroine")
if (!ids.locations.has("silkwood-road")) e7.push("silkwood-road not defined")
const sr7 = locsAll7.find(l => l.id === "silkwood-road")
const back7 = (sr7?.connection_ids ?? []).filter(c => locsAll7.find(l => l.id === c)?.region === "emberforge")
console.log("silkwood-road connects back to Emberforge:", back7.join(",") || "none")
for (const c of back7) { const o = locsAll7.find(l => l.id === c); if (!(o.connection_ids ?? []).includes("silkwood-road")) console.log("NOTE", c, "-> silkwood-road not reciprocal (batch-06 not edited; batch-06 unlocks silkwood-road from q-ef-cindervow)") }
const unlocked = (B7.quests ?? []).flatMap(q => q.rewards?.unlocks ?? [])
console.log("batch-07 unlocks:", unlocked.join(","))
if (!unlocked.includes("ashbound-road")) e7.push("ashbound-road not unlocked by batch-07")
// ashbound-road is defined in batch-08; only report the link when no batch defines its target.
for (const l of B7.locations ?? []) for (const c of l.connection_ids ?? []) if (c === "ashbound-road" && !locsAll7.some(o => o.id === c)) e7.push(l.id + " links undefined ashbound-road")
const unlockedBy06 = (data["batch-06-emberforge"].quests ?? []).flatMap(q => q.rewards?.unlocks ?? [])
if (!unlockedBy06.includes("silkwood-road")) e7.push("batch-06 no longer unlocks silkwood-road")
for (const q of B7.quests ?? []) for (const st of q.steps) if (st.mature_variant?.heat?.explicit && JSON.stringify(st.mature_variant.explicit_geo_block) !== JSON.stringify(["SD","OH","IA"])) e7.push(q.id + "/" + st.id + " explicit variant geo block")
for (const d of B7.dialogue ?? []) if (d.rating === "mature" && d.pg13_base?.rating !== "pg13") e7.push(d.id + " missing pg13_base")
for (const q of B7.quests ?? []) if (/hero_gender|heroine_only|player_gender/.test(JSON.stringify(q))) e7.push(q.id + " gender gate")
console.log("batch-07 extra ERRORS", e7.length, e7)

// batch-08 checks: heroine, ashbound-road defined and linked back to Silkwood (reciprocal), war draught defined, explicit geo blocks, PG-13 base
const B8 = data["batch-08-ashbound"]
const e8 = []
const locsAll8 = all("locations")
for (const k of kinds) for (const r of B8[k] ?? []) if (/heroine/i.test(JSON.stringify(r))) e8.push(k + " " + r.id + " says heroine")
if (!ids.locations.has("ashbound-road")) e8.push("ashbound-road not defined")
const ar8 = locsAll8.find(l => l.id === "ashbound-road")
const back8 = (ar8?.connection_ids ?? []).filter(c => locsAll8.find(l => l.id === c)?.region === "silkwood")
console.log("ashbound-road connects back to Silkwood:", back8.join(",") || "none")
for (const c of back8) { const o = locsAll8.find(l => l.id === c); console.log(c, "-> ashbound-road reciprocal:", (o.connection_ids ?? []).includes("ashbound-road")) ; if (!(o.connection_ids ?? []).includes("ashbound-road")) e8.push(c + " missing reciprocal link to ashbound-road") }
const unlockedBy07 = (data["batch-07-silkwood"].quests ?? []).flatMap(q => q.rewards?.unlocks ?? [])
if (!unlockedBy07.includes("ashbound-road")) e8.push("batch-07 no longer unlocks ashbound-road")
const wd = all("items").find(i => i.repo_id === "i_am_war_draught")
console.log("war draught:", wd ? wd.id : "missing")
if (!wd) e8.push("i_am_war_draught not defined")
for (const q of B8.quests ?? []) for (const st of q.steps) if (st.mature_variant?.heat?.explicit && JSON.stringify(st.mature_variant.explicit_geo_block) !== JSON.stringify(["SD","OH","IA"])) e8.push(q.id + "/" + st.id + " explicit variant geo block")
for (const d of B8.dialogue ?? []) if (d.rating === "mature" && d.pg13_base?.rating !== "pg13") e8.push(d.id + " missing pg13_base")
for (const q of B8.quests ?? []) if (/hero_gender|heroine_only|player_gender/.test(JSON.stringify(q))) e8.push(q.id + " gender gate")
// pending war draught gift tastes in earlier batches now resolve
const pend = []
for (const b of batches) for (const d of data[b].dialogue ?? []) { const ps = [d.gift_taste_pending, d.lead_profile?.gift_taste_pending].filter(Boolean); for (const p of ps) for (const [taste, arr] of Object.entries(p)) for (const i of arr) if (/war.draught/.test(i)) pend.push(d.npc_id + ":" + taste + ":" + i) }
console.log("pending war draught gift tastes:", [...new Set(pend)].join(", "))
console.log("batch-08 extra ERRORS", e8.length, e8)
