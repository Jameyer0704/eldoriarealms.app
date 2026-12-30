"use client"

import { useRef, useState } from "react"
import {
  ArrowUp,
  ArrowUpDown,
  Axe,
  Bone,
  Bug,
  ChevronDown,
  Dog,
  Ear,
  Eye,
  Feather,
  Flame,
  Footprints,
  GitCompareArrows,
  Ghost,
  Hammer,
  Hand,
  Heart,
  ListFilter,
  PawPrint,
  Pickaxe,
  Rat,
  Search,
  SearchX,
  Shield,
  ShieldHalf,
  Skull,
  Snowflake,
  Sword,
  Swords,
  TreePine,
  VenetianMask,
  X,
  type LucideIcon,
} from "lucide-react"
import type { Creature } from "./catalog"
import { CreatureComparison, type Pair } from "./creature-comparison"
import styles from "./bestiary.module.css"

const marks: Record<Creature["name"], LucideIcon> = {
  bandit: VenetianMask,
  bugbear: Axe,
  cultist: Eye,
  "dire wolf": PawPrint,
  ghoul: Hand,
  gnoll: Bone,
  goblin: Ear,
  hobgoblin: ShieldHalf,
  kobold: Pickaxe,
  ogre: Hammer,
  orc: Sword,
  owlbear: Feather,
  rat: Rat,
  skeleton: Skull,
  spider: Bug,
  troll: TreePine,
  wight: Snowflake,
  wolf: Dog,
  wraith: Ghost,
  "young dragon": Flame,
  zombie: Footprints,
}

function CreatureRow({
  creature,
  pair,
  onCompare,
}: {
  creature: Creature
  pair: Pair
  onCompare: (creature?: Creature) => void
}) {
  const { kind, label, ac, avgHp, rating, hitDice, note } = creature
  const Mark = marks[creature.name]
  const selected = pair.some((entry) => entry?.name === creature.name)
  const canAdd = !selected && pair.includes(null)
  return (
    <details className={styles.entry}>
      <summary className={styles.row}>
        <span className={styles.identity}>
          <span className={styles.mark} data-kind={kind}>
            <Mark size={20} aria-hidden />
          </span>
          <span>
            <strong>{label}</strong>
            <span className={styles.kind}>
              {kind}
              {selected && <span className={styles.picked}> · Selected</span>}
            </span>
          </span>
        </span>
        <span>
          <span className={styles.statLabel}>Armor class </span>
          {ac}
        </span>
        <span>
          <span className={styles.statLabel}>Average hit points </span>
          {avgHp}
        </span>
        <span>
          <span className={styles.statLabel}>Challenge rating </span>
          {rating}
        </span>
        <ChevronDown size={18} aria-hidden />
      </summary>
      <div className={styles.observation}>
        <p>{note}</p>
        <div className={styles.entryActions}>
          <p>
            Hit dice <b>{hitDice}</b>
          </p>
          <button
            type="button"
            aria-haspopup="dialog"
            aria-label={canAdd ? `Compare ${label}` : "View comparison"}
            onClick={() => onCompare(canAdd ? creature : undefined)}
          >
            <GitCompareArrows size={16} aria-hidden />
            {canAdd ? "Compare" : "View comparison"}
          </button>
        </div>
      </div>
    </details>
  )
}

export function CreatureIndex({ creatures }: { creatures: readonly Creature[] }) {
  const input = useRef<HTMLInputElement>(null)
  const [comparing, setComparing] = useState(false)
  const [pair, setPair] = useState<Pair>([null, null])
  const [query, setQuery] = useState("")
  const [kind, setKind] = useState("")
  const [sort, setSort] = useState("name")
  const chosen = pair.flatMap((entry) => (entry ? [entry.label] : []))
  const kinds = Array.from(new Set(creatures.map((creature) => creature.kind))).sort()
  const term = query.trim().toLowerCase().replace(/\s+/g, " ")
  const sorted = [...creatures].sort((a, b) => {
    const byName = a.label.localeCompare(b.label, "en")
    switch (sort) {
      case "cr-asc":
        return a.cr - b.cr || byName
      case "cr-desc":
        return b.cr - a.cr || byName
      case "hp":
        return b.avgHp - a.avgHp || byName
      case "ac":
        return b.ac - a.ac || byName
      default:
        return byName
    }
  })
  const visible = new Set(
    sorted.filter(
      (creature) =>
        (!kind || creature.kind === kind) && creature.label.toLowerCase().includes(term),
    ),
  )

  function clearFilters() {
    setQuery("")
    setKind("")
    input.current?.focus()
  }

  function compare(creature?: Creature) {
    if (creature) {
      if (!pair[0]) setPair([creature, pair[1]])
      else if (!pair[1]) setPair([pair[0], creature])
    }
    setComparing(true)
  }

  return (
    <section aria-label="Creature index">
      <div className={styles.tools} role="search" aria-label="Find creatures">
        <label className={styles.control}>
          <Search size={19} aria-hidden />
          <input
            ref={input}
            id="creature-search"
            type="search"
            aria-label="Search by name"
            placeholder="Search by name"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label className={styles.control}>
          <ListFilter size={18} aria-hidden />
          <select
            aria-label="Creature type"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            <option value="">All types</option>
            {kinds.map((type) => (
              <option key={type}>{type}</option>
            ))}
          </select>
          <ChevronDown size={16} aria-hidden />
        </label>
        <label className={styles.control}>
          <ArrowUpDown size={17} aria-hidden />
          <select
            aria-label="Sort by"
            value={sort}
            onChange={(event) => setSort(event.target.value)}
          >
            <option value="name">Name A–Z</option>
            <option value="cr-asc">Lowest CR</option>
            <option value="cr-desc">Highest CR</option>
            <option value="hp">Highest HP</option>
            <option value="ac">Highest AC</option>
          </select>
          <ChevronDown size={16} aria-hidden />
        </label>
      </div>

      <div className={styles.count}>
        <p role="status" aria-atomic="true">
          {visible.size} of {creatures.length} creatures
        </p>
        {(query || kind) && (
          <button
            className={styles.clear}
            type="button"
            aria-label="Clear filters"
            onClick={clearFilters}
          >
            <X size={15} aria-hidden />{" "}
            <span>
              Clear<span> filters</span>
            </span>
          </button>
        )}
        <button
          type="button"
          aria-haspopup="dialog"
          aria-label="Compare creatures"
          aria-describedby={chosen.length ? "comparison-selection" : undefined}
          onClick={() => compare()}
        >
          <GitCompareArrows size={17} aria-hidden /> Compare
          {chosen.length > 0 && <span aria-hidden>({chosen.length})</span>}
        </button>
        {chosen.length > 0 && (
          <span id="comparison-selection" hidden>
            Selected for comparison — {chosen.join(" and ")}
          </span>
        )}
      </div>
      <CreatureComparison
        open={comparing}
        onClose={() => setComparing(false)}
        creatures={creatures}
        pair={pair}
        onChange={setPair}
      />

      {visible.size > 0 && (
        <div className={`${styles.row} ${styles.headings}`} aria-hidden="true">
          <span>Creature</span>
          <span>
            <Shield size={15} /> AC
          </span>
          <span>
            <Heart size={15} /> Avg HP
          </span>
          <span>
            <Swords size={15} /> CR
          </span>
        </div>
      )}
      {/* Keep each native disclosure mounted so a temporary filter preserves its open state. */}
      <ul className={styles.list} aria-label="Creatures" hidden={visible.size === 0}>
        {sorted.map((creature) => (
          <li key={creature.name} hidden={!visible.has(creature)}>
            <CreatureRow creature={creature} onCompare={compare} pair={pair} />
          </li>
        ))}
      </ul>
      {visible.size > 0 ? (
        <a className={styles.returnLink} href="#creature-search">
          <ArrowUp size={16} aria-hidden /> Back to search
        </a>
      ) : (
        <div className={styles.empty}>
          <SearchX size={28} aria-hidden />
          <h2>No creatures found</h2>
          <p>Try a shorter name or choose a different type.</p>
        </div>
      )}
    </section>
  )
}
