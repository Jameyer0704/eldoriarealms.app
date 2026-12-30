import { lookupMonster, type MonsterStats } from "@/lib/game/monsters"

// The game exposes a fuzzy lookup, not a roster. Only the fixed names below may
// supply reference stats. Never resolve a player's search as a combat lookup.
export function exactStats(name: string) {
  const stats = lookupMonster(name)
  if (stats?.name !== name) return null
  return { name, ac: stats.ac, avgHp: stats.avgHp, cr: stats.cr, hitDice: stats.hitDice }
}

type Kind = "Beast" | "Dragon" | "Giant" | "Humanoid" | "Monstrosity" | "Undead"

// These observations and groupings belong to the guide. They add no encounter rules.
const notes = [
  [
    "bandit",
    "Humanoid",
    "On the road out of Lantern Quay, look for a toll rope with a sailor’s knot. The town watch uses chains.",
  ],
  [
    "bugbear",
    "Humanoid",
    "A bugbear can pass through the hedge without snapping a twig. Look high among the thorns for tufts of its shaggy coat.",
  ],
  [
    "cultist",
    "Humanoid",
    "A ring of candle ends can outlast the meeting. Look for a single mark pressed into every pool of wax.",
  ],
  [
    "dire wolf",
    "Beast",
    "A single paw print can span a human hand. Long guard hairs snag on branches well above an ordinary wolf’s back.",
  ],
  [
    "ghoul",
    "Undead",
    "Fresh scratches run down the sides of old burial stones. Beneath them, the soil smells faintly of spoiled meat.",
  ],
  [
    "gnoll",
    "Humanoid",
    "A high, laughing call carries over the dunes. Up close, a sloping back and a bristling mane give the caller away.",
  ],
  [
    "goblin",
    "Humanoid",
    "Little triangular ears show above the reeds before the rest of the face. A second pair often appears farther down the bank.",
  ],
  [
    "hobgoblin",
    "Humanoid",
    "A row of iron heel marks, evenly spaced, often leads to a camp with every bedroll tied the same way.",
  ],
  [
    "kobold",
    "Humanoid",
    "Narrow claw prints flank a thin line in the silt where a scaly tail dragged behind.",
  ],
  [
    "ogre",
    "Giant",
    "A splintered doorframe tells you how tall the visitor was. The whole door may turn up later as a makeshift seat.",
  ],
  [
    "orc",
    "Humanoid",
    "Lower tusks rise past the upper lip. Some travelers fit theirs with engraved silver caps, each with a different pattern.",
  ],
  [
    "owlbear",
    "Monstrosity",
    "Search the claw marks on a pine for barred feathers. They catch in the resin when an owlbear rubs its shoulders against the trunk.",
  ],
  [
    "rat",
    "Beast",
    "Twin grooves along the rim of a grain barrel give away the teeth that made them.",
  ],
  [
    "skeleton",
    "Undead",
    "In the Salt Archive, a loose joint sounds much like a quill tapping against an empty inkwell.",
  ],
  [
    "spider",
    "Beast",
    "The giant spider spins lines thick enough to hold beads of fog. At sunrise, an entire archway can shine with them.",
  ],
  [
    "troll",
    "Giant",
    "Under a low bridge, follow the long grooves left by knuckles in the mud. The footprints lie well inside them.",
  ],
  [
    "wight",
    "Undead",
    "Rust seals the rings of its mail together. A cold light still moves behind the narrow slit of the helm.",
  ],
  [
    "wolf",
    "Beast",
    "In soft snow, a pack may leave what looks like a single trail. Watch where it fans out at a bend.",
  ],
  [
    "wraith",
    "Undead",
    "The edges of its cloak unravel like smoke. Even on a wet quay, no footprints follow it.",
  ],
  [
    "young dragon",
    "Dragon",
    "Where the cliff path ends, two wide sweeps in the dust mark the first downstroke of a pair of wings.",
  ],
  [
    "zombie",
    "Undead",
    "One heel drags a shallow furrow between uneven steps. In quiet streets you can hear the scrape before you see the walker.",
  ],
] as const satisfies readonly [name: string, kind: Kind, note: string][]

export type Creature = Readonly<
  MonsterStats & {
    name: (typeof notes)[number][0]
    label: string
    rating: string
    kind: Kind
    note: string
  }
>

const fractions = new Map([
  [0.125, "1/8"],
  [0.25, "1/4"],
  [0.5, "1/2"],
])

export const bestiary: readonly Creature[] = notes.flatMap(([name, kind, note]) => {
  const stats = exactStats(name)
  if (!stats) return []
  // The spider block in monsters.ts describes a giant spider.
  const displayName = name === "spider" ? "giant spider" : name
  const label = displayName.replace(/\b\w/g, (c) => c.toUpperCase())
  const rating = fractions.get(stats.cr) ?? String(stats.cr)
  return [{ ...stats, name, label, rating, kind, note }]
})
