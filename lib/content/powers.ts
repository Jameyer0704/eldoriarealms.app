import type { LibraryPower } from "@/lib/content/library"

/** 36 scene powers — includes hollow_crown_listen. */
export const POWERS: LibraryPower[] = [
  {
    kind: "power",
    id: "rivervale_bridge_light",
    name: "Bridge Light Oath",
    sensory: "Lantern oil rises sharp when you swear at the toll bowl.",
    mechanical: "an open promise",
    regionId: "rivervale",
    cost: "an open promise",
    consequence: "The bridge lanterns stay lit until you break the promise."
  },
  {
    kind: "power",
    id: "rivervale_ferry_silence",
    name: "Ferry Silence",
    sensory: "Mist dulls oarlocks when you hold your breath mid-river.",
    mechanical: "a short rest",
    regionId: "rivervale",
    cost: "a short rest",
    consequence: "The ferry crosses once without a speaking voice aboard."
  },
  {
    kind: "power",
    id: "rivervale_cellar_hide",
    name: "Cellar Hide",
    sensory: "Apple rot covers your trail if you stand still between casks.",
    mechanical: "spend rivervale_orchard_knife",
    regionId: "rivervale",
    cost: "spend rivervale_orchard_knife",
    consequence: "Crowd noise hides one confession in the taproom above."
  },
  {
    kind: "power",
    id: "rivervale_toll_truth",
    name: "Toll Truth",
    sensory: "Toll chalk glows when a lie passes the bowl.",
    mechanical: "spend rivervale_copper_tag",
    regionId: "rivervale",
    cost: "spend rivervale_copper_tag",
    consequence: "One lie about payment is spoken aloud by the payer."
  },
  {
    kind: "power",
    id: "rivervale_mill_wake",
    name: "Mill Wake",
    sensory: "Wheel spray knocks fatigue off like flour from a sleeve.",
    mechanical: "a long rest",
    regionId: "rivervale",
    cost: "a long rest",
    consequence: "Allies awake at the mill with one hour of steady focus."
  },
  {
    kind: "power",
    id: "llerivalen_mask_poise",
    name: "Mask Poise",
    sensory: "Velvet steadies your hands while a fan stays closed.",
    mechanical: "an open promise",
    regionId: "llerivalen",
    cost: "an open promise",
    consequence: "You may refuse one social push without raising voice."
  },
  {
    kind: "power",
    id: "llerivalen_debt_pause",
    name: "Debt Pause",
    sensory: "Wax on debt slates refuses to dry for one beat.",
    mechanical: "a short rest",
    regionId: "llerivalen",
    cost: "a short rest",
    consequence: "A named debt cannot be collected until dawn."
  },
  {
    kind: "power",
    id: "llerivalen_gallery_whisper",
    name: "Gallery Whisper",
    sensory: "Mirrors carry whispers only to the listener you choose.",
    mechanical: "spend llerivalen_mask_pin",
    regionId: "llerivalen",
    cost: "spend llerivalen_mask_pin",
    consequence: "One whisper crosses the gallery unheard by others."
  },
  {
    kind: "power",
    id: "llerivalen_court_bow",
    name: "Court Bow",
    sensory: "Marble remembers posture that honors without submission.",
    mechanical: "a long rest",
    regionId: "llerivalen",
    cost: "a long rest",
    consequence: "Guards assume you belong for the next court scene."
  },
  {
    kind: "power",
    id: "hollow_crown_listen",
    name: "Hollow Crown Listen",
    sensory: "Cold gold tastes like rain on the tongue for one breath.",
    mechanical: "an open promise",
    regionId: "llerivalen",
    cost: "an open promise",
    consequence: "The next name you hear is the one the crown tried to drink."
  },
  {
    kind: "power",
    id: "silvergale_fog_read",
    name: "Fog Read",
    sensory: "Salt fogs your lashes until numbers on buoys read true.",
    mechanical: "a short rest",
    regionId: "silvergale",
    cost: "a short rest",
    consequence: "You read one harbor sign through heavy fog."
  },
  {
    kind: "power",
    id: "silvergale_tide_hold",
    name: "Tide Hold",
    sensory: "Tide glass stills in your palm for a single heartbeat.",
    mechanical: "an open promise",
    regionId: "silvergale",
    cost: "an open promise",
    consequence: "Water level holds steady while you cross one pier."
  },
  {
    kind: "power",
    id: "silvergale_vault_knock",
    name: "Vault Knock",
    sensory: "Silver thread vibrates when a vault latch hears truth.",
    mechanical: "spend silvergale_tide_compass",
    regionId: "silvergale",
    cost: "spend silvergale_tide_compass",
    consequence: "A vault door answers knock if the story told is true."
  },
  {
    kind: "power",
    id: "silvergale_moon_call",
    name: "Moon Call",
    sensory: "Moonlight gathers on your knuckles like wet chalk.",
    mechanical: "a long rest",
    regionId: "silvergale",
    cost: "a long rest",
    consequence: "One ally hears your signal across open water."
  },
  {
    kind: "power",
    id: "silvergale_rope_walk",
    name: "Rope Walk",
    sensory: "Rope fibers hum underfoot like a pilot's lullaby.",
    mechanical: "spend silvergale_pilot_whistle",
    regionId: "silvergale",
    cost: "spend silvergale_pilot_whistle",
    consequence: "You cross one slick rope line without a check."
  },
  {
    kind: "power",
    id: "frosthold_rime_step",
    name: "Rime Step",
    sensory: "Crust snow accepts your weight like a forgiven oath.",
    mechanical: "a short rest",
    regionId: "frosthold",
    cost: "a short rest",
    consequence: "You traverse ice without leaving prints for one hour."
  },
  {
    kind: "power",
    id: "frosthold_hearth_share",
    name: "Hearth Share",
    sensory: "Hearth coals split warmth without shrinking the fire.",
    mechanical: "an open promise",
    regionId: "frosthold",
    cost: "an open promise",
    consequence: "Allies gain shelter credit at one exile hearth."
  },
  {
    kind: "power",
    id: "frosthold_honor_stand",
    name: "Honor Stand",
    sensory: "Ash ring around your boots warns riders you are under oath.",
    mechanical: "a long rest",
    regionId: "frosthold",
    cost: "a long rest",
    consequence: "One accusation must be answered publicly before combat."
  },
  {
    kind: "power",
    id: "frosthold_ice_listen",
    name: "Ice Listen",
    sensory: "Glacier cracks spell words if you press an ear.",
    mechanical: "spend frosthold_ashvein_sash",
    regionId: "frosthold",
    cost: "spend frosthold_ashvein_sash",
    consequence: "You learn one true line carved in ice nearby."
  },
  {
    kind: "power",
    id: "frosthold_wolf_warn",
    name: "Wolf Warn",
    sensory: "Wolf tooth clicks once when predators near camp.",
    mechanical: "spend frosthold_hearth_tooth",
    regionId: "frosthold",
    cost: "spend frosthold_hearth_tooth",
    consequence: "Camp hears your wolf warning in dreams tonight."
  },
  {
    kind: "power",
    id: "emberforge_spark_mark",
    name: "Spark Mark",
    sensory: "Forge sparks write a line on steel that fades by dawn.",
    mechanical: "a short rest",
    regionId: "emberforge",
    cost: "a short rest",
    consequence: "Mark one item so allies recognize it in smoke."
  },
  {
    kind: "power",
    id: "emberforge_quench_calm",
    name: "Quench Calm",
    sensory: "Quench steam smells like rain on hot stone.",
    mechanical: "an open promise",
    regionId: "emberforge",
    cost: "an open promise",
    consequence: "Tempers cool in the forge scene; no fist strikes iron."
  },
  {
    kind: "power",
    id: "emberforge_slag_story",
    name: "Slag Story",
    sensory: "Slag glass shows a scene only you can narrate.",
    mechanical: "spend emberforge_artificer_hammer",
    regionId: "emberforge",
    cost: "spend emberforge_artificer_hammer",
    consequence: "Replay one minute of forge memory everyone accepts."
  },
  {
    kind: "power",
    id: "emberforge_coal_song",
    name: "Coal Song",
    sensory: "Coal dust vibrates in your throat like a bell note.",
    mechanical: "a long rest",
    regionId: "emberforge",
    cost: "a long rest",
    consequence: "Metalworkers heed your request once without payment."
  },
  {
    kind: "power",
    id: "emberforge_blade_pause",
    name: "Blade Pause",
    sensory: "Blade song halts mid-note while you choose mercy.",
    mechanical: "spend emberforge_slag_mold",
    regionId: "emberforge",
    cost: "spend emberforge_slag_mold",
    consequence: "A finishing blow becomes disarm for one strike."
  },
  {
    kind: "power",
    id: "silkwood_path_bargain",
    name: "Path Bargain",
    sensory: "Moss parts when you offer a story instead of coin.",
    mechanical: "an open promise",
    regionId: "silkwood",
    cost: "an open promise",
    consequence: "Forest paths open one forbidden shortcut until moonset."
  },
  {
    kind: "power",
    id: "silkwood_sap_wake",
    name: "Sap Wake",
    sensory: "Sap warmth clears fogged minds like chewed resin.",
    mechanical: "a short rest",
    regionId: "silkwood",
    cost: "a short rest",
    consequence: "One ally shakes off charm rooted in woodland fear."
  },
  {
    kind: "power",
    id: "silkwood_grin_trade",
    name: "Grin Trade",
    sensory: "Toothy charm flashes; the forest logs your smile.",
    mechanical: "spend silkwood_forest_pin",
    regionId: "silkwood",
    cost: "spend silkwood_forest_pin",
    consequence: "Trade your grin for safe passage past one guardian."
  },
  {
    kind: "power",
    id: "silkwood_story_echo",
    name: "Story Echo",
    sensory: "Your voice returns from roots with an extra truth.",
    mechanical: "a long rest",
    regionId: "silkwood",
    cost: "a long rest",
    consequence: "Hear one honest answer from a tree that listened."
  },
  {
    kind: "power",
    id: "silkwood_thorn_bind",
    name: "Thorn Bind",
    sensory: "Thorns grip boots, not throats, when you command.",
    mechanical: "spend silkwood_wick_lantern",
    regionId: "silkwood",
    cost: "spend silkwood_wick_lantern",
    consequence: "Restrain one foe with vines without piercing skin."
  },
  {
    kind: "power",
    id: "ashbound_horn_hush",
    name: "Horn Hush",
    sensory: "Resin mute slides over brass; war waits one breath.",
    mechanical: "a short rest",
    regionId: "ashbound_marches",
    cost: "a short rest",
    consequence: "No horn starts battle for ten minutes nearby."
  },
  {
    kind: "power",
    id: "ashbound_scar_read",
    name: "Scar Read",
    sensory: "Scar maps burn briefly on the inside of your eyelids.",
    mechanical: "an open promise",
    regionId: "ashbound_marches",
    cost: "an open promise",
    consequence: "You know one ambush line drawn in march dust."
  },
  {
    kind: "power",
    id: "ashbound_company_line",
    name: "Company Line",
    sensory: "Chalk roster names steady when you call roll.",
    mechanical: "a long rest",
    regionId: "ashbound_marches",
    cost: "a long rest",
    consequence: "Company will not rout while you stand in front."
  },
  {
    kind: "power",
    id: "ashbound_border_trade",
    name: "Border Trade",
    sensory: "Truce tin taste makes both sides lower sights.",
    mechanical: "spend ashbound_marches_scar_cloak",
    regionId: "ashbound_marches",
    cost: "spend ashbound_marches_scar_cloak",
    consequence: "Swap supplies once across a line without shots."
  },
  {
    kind: "power",
    id: "ashbound_dust_hide",
    name: "Dust Hide",
    sensory: "March dust coats you until banners look elsewhere.",
    mechanical: "spend ashbound_marches_march_goggles",
    regionId: "ashbound_marches",
    cost: "spend ashbound_marches_march_goggles",
    consequence: "Hide a squad's movement through one patrol pass."
  },
  {
    kind: "power",
    id: "ashbound_war_pause",
    name: "War Pause",
    sensory: "Drum skin goes slack when you lay palm on it.",
    mechanical: "an open promise",
    regionId: "ashbound_marches",
    cost: "an open promise",
    consequence: "Violence pauses until someone breaks a sworn truce."
  }
] as LibraryPower[]

export function lookupPower(id: string): LibraryPower | undefined {
  return POWERS.find((power) => power.id === id)
}
