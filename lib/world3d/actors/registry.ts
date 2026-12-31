import type { AnimState } from "@/lib/world3d/types"
import {
  HUMANOID_CLIP_MAP,
  SKELETON_CLIP_MAP,
  animUrlsFor,
  clipMapFor,
  type RigFamily,
} from "@/lib/world3d/actors/clips"
import type { OutfitPreset } from "@/lib/world3d/actors/tint"

export interface ActorModelDef {
  id: string
  url: string
  family: RigFamily
  clipMap: Record<AnimState, string>
  animUrls: readonly string[]
  attackStyle?: string
  scale?: number
  outfit?: OutfitPreset
  label: string
}

function humanoid(
  id: string,
  file: string,
  label: string,
  extras: Partial<ActorModelDef> = {},
): ActorModelDef {
  return {
    id,
    url: `/models/characters/${file}`,
    family: "humanoid",
    clipMap: HUMANOID_CLIP_MAP,
    animUrls: animUrlsFor("humanoid"),
    label,
    ...extras,
  }
}

function undead(
  id: string,
  file: string,
  label: string,
  extras: Partial<ActorModelDef> = {},
): ActorModelDef {
  return {
    id,
    url: `/models/characters/${file}`,
    family: "skeleton",
    clipMap: SKELETON_CLIP_MAP,
    animUrls: animUrlsFor("skeleton"),
    label,
    outfit: {
      tint: { skin: "#b7c2b4", hair: "#8a8680", outfit: "#3a4038" },
      ...(extras.outfit ?? {}),
    },
    ...extras,
  }
}

const HIDE_HOOD = ["Male_Ranger_Head_Hood", "Female_Ranger_Head_Hood"]

export const MODEL_REGISTRY: Record<string, ActorModelDef> = {
  "player.knight": humanoid("player.knight", "fighter.glb", "Knight", {
    attackStyle: "onehand",
    outfit: { tint: { outfit: "#8a9098", accent: "#d8c48a" } },
  }),
  "player.fighter": humanoid("player.fighter", "fighter.glb", "Fighter", {
    attackStyle: "onehand",
  }),
  "player.paladin": humanoid("player.paladin", "fighter.glb", "Paladin", {
    attackStyle: "onehand",
    outfit: { tint: { outfit: "#d8c48a" } },
  }),
  "player.cleric": humanoid("player.cleric", "fighter.glb", "Cleric", {
    attackStyle: "onehand",
    outfit: { tint: { outfit: "#c9d4e8" } },
  }),
  "player.wizard": humanoid("player.wizard", "wizard.glb", "Wizard", {
    attackStyle: "magic",
  }),
  "player.mage": humanoid("player.mage", "wizard.glb", "Mage", { attackStyle: "magic" }),
  "player.sorcerer": humanoid("player.sorcerer", "wizard.glb", "Sorcerer", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#7a3b8a" } },
  }),
  "player.warlock": humanoid("player.warlock", "wizard.glb", "Warlock", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#3b2a4a" } },
  }),
  "player.rogue": humanoid("player.rogue", "rogue.glb", "Rogue", {
    attackStyle: "dual",
  }),
  "player.bard": humanoid("player.bard", "rogue.glb", "Bard", {
    attackStyle: "onehand",
    outfit: { hide: HIDE_HOOD, tint: { outfit: "#8a3d4a" } },
  }),
  "player.monk": humanoid("player.monk", "rogue.glb", "Monk", {
    attackStyle: "unarmed",
    outfit: { hide: HIDE_HOOD, tint: { outfit: "#c4b08a" } },
  }),
  "player.ranger": humanoid("player.ranger", "ranger.glb", "Ranger", {
    attackStyle: "bow",
  }),
  "player.druid": humanoid("player.druid", "ranger.glb", "Druid", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#3f6b45" } },
  }),
  "player.barbarian": humanoid("player.barbarian", "fighter.glb", "Barbarian", {
    attackStyle: "twohand",
    outfit: { tint: { outfit: "#6a5340" } },
  }),

  "npc.townsfolk.merchant": humanoid("npc.townsfolk.merchant", "merchant.glb", "Merchant"),
  "npc.townsfolk.fisher": humanoid("npc.townsfolk.fisher", "fisher.glb", "Fisher"),
  "npc.townsfolk.guard": humanoid("npc.townsfolk.guard", "guard.glb", "Harbor Guard"),
  "npc.townsfolk.innkeep": humanoid("npc.townsfolk.innkeep", "innkeep.glb", "Innkeep"),
  "npc.townsfolk.dockhand": humanoid("npc.townsfolk.dockhand", "fisher.glb", "Dockhand", {
    outfit: { tint: { outfit: "#6a5340" } },
  }),

  "npc.nerissa": humanoid("npc.nerissa", "nerissa.glb", "Nerissa Solis", {
    attackStyle: "magic",
    outfit: {
      tint: { outfit: "#1f6f78", hair: "#c43b2c", accent: "#d7c08a" },
      emissive: "#1a8a86",
      emissiveIntensity: 0.08,
    },
  }),
  "npc.nerissa_tide": humanoid("npc.nerissa_tide", "nerissa.glb", "Nerissa Solis", {
    attackStyle: "magic",
    outfit: {
      tint: { outfit: "#1f6f78", hair: "#c43b2c", accent: "#d7c08a" },
      emissive: "#1a8a86",
      emissiveIntensity: 0.08,
    },
  }),
  "npc.cael": humanoid("npc.cael", "cael.glb", "Lord Cael Maren", {
    outfit: { tint: { outfit: "#1a1d28", hair: "#1a1618", accent: "#c5c8d0" } },
  }),
  "npc.cael_maren": humanoid("npc.cael_maren", "cael.glb", "Lord Cael Maren", {
    outfit: { tint: { outfit: "#1a1d28", hair: "#1a1618", accent: "#c5c8d0" } },
  }),
  "npc.kael": humanoid("npc.kael", "kael.glb", "Kael Thornmantle", {
    attackStyle: "bow",
    outfit: { tint: { outfit: "#6b4428", hair: "#1c1614", accent: "#4a3424" } },
  }),
  "npc.kael_rivervale": humanoid("npc.kael_rivervale", "kael.glb", "Kael Thornmantle", {
    attackStyle: "bow",
    outfit: { tint: { outfit: "#6b4428", hair: "#1c1614", accent: "#4a3424" } },
  }),
  "npc.miri": humanoid("npc.miri", "innkeep.glb", "Miri"),
  "npc.orren": humanoid("npc.orren", "cael.glb", "Orren Vale", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#1a1f33", hair: "#3a3d48" } },
  }),
  "npc.ysra": humanoid("npc.ysra", "ranger.glb", "Ysra Venn", {
    outfit: { tint: { outfit: "#1e3a5f", hair: "#2a2420" } },
  }),
  "npc.seraphine": humanoid("npc.seraphine", "nerissa.glb", "Seraphine DuMont", {
    outfit: { tint: { outfit: "#4a2a3a", hair: "#2a1c18", accent: "#d7c08a" } },
  }),

  "enemy.dock-thug": humanoid("enemy.dock-thug", "thug.glb", "Dock Thug", {
    attackStyle: "dual",
  }),
  "enemy.thug": humanoid("enemy.thug", "thug.glb", "Harbor Bruiser", {
    attackStyle: "twohand",
    outfit: { tint: { outfit: "#4a3028" } },
  }),
  "enemy.skeleton.minion": undead("enemy.skeleton.minion", "merchant.glb", "Skeleton"),
  "enemy.skeleton.warrior": undead("enemy.skeleton.warrior", "guard.glb", "Skeleton Warrior"),
  "enemy.skeleton.rogue": undead("enemy.skeleton.rogue", "thug.glb", "Skeleton Rogue"),
  "enemy.skeleton.mage": undead("enemy.skeleton.mage", "wizard.glb", "Skeleton Mage", {
    attackStyle: "magic",
  }),
}

const ALIASES: Record<string, string> = {
  player: "player.fighter",
  knight: "player.knight",
  fighter: "player.fighter",
  mage: "player.mage",
  wizard: "player.wizard",
  rogue: "player.rogue",
  ranger: "player.ranger",
  barbarian: "player.barbarian",
  nerissa: "npc.nerissa",
  "nerissa-solis": "npc.nerissa",
  "nerissa-tide": "npc.nerissa_tide",
  nerissa_tide: "npc.nerissa_tide",
  cael: "npc.cael",
  "cael-maren": "npc.cael_maren",
  cael_maren: "npc.cael_maren",
  kael: "npc.kael",
  "kael-thornmantle": "npc.kael",
  kael_thornmantle: "npc.kael",
  ysra: "npc.ysra",
  "ysra-venn": "npc.ysra",
  ysra_venn: "npc.ysra",
  seraphine: "npc.seraphine",
  "seraphine-dumont": "npc.seraphine",
  seraphine_dumont: "npc.seraphine",
  sera_llerivalen: "npc.seraphine",
  "sera-llerivalen": "npc.seraphine",
  orren: "npc.orren",
  "orren-vale": "npc.orren",
  orren_vale: "npc.orren",
  miri: "npc.miri",
  "miri-lark": "npc.miri",
  miri_lark: "npc.miri",
  "corwin-tamsell": "npc.townsfolk.merchant",
  corwin_tamsell: "npc.townsfolk.merchant",
  merchant: "npc.townsfolk.merchant",
  fisher: "npc.townsfolk.fisher",
  guard: "npc.townsfolk.guard",
  innkeep: "npc.townsfolk.innkeep",
  thug: "enemy.dock-thug",
  "dock-thug": "enemy.dock-thug",
  dock_thug: "enemy.dock-thug",
  skeleton: "enemy.skeleton.minion",
}

export const FALLBACK_MODEL_ID = "player.fighter"

export function resolveModelId(modelId: string): string {
  if (MODEL_REGISTRY[modelId]) return modelId
  const alias = ALIASES[modelId]
  if (alias && MODEL_REGISTRY[alias]) return alias
  return FALLBACK_MODEL_ID
}

export function getModelDef(modelId: string): ActorModelDef {
  return MODEL_REGISTRY[resolveModelId(modelId)]
}

export function listModelIds(): string[] {
  return Object.keys(MODEL_REGISTRY)
}

export function uniqueCharacterFiles(): string[] {
  return [...new Set(Object.values(MODEL_REGISTRY).map((def) => def.url))]
}

export function clipMapForModel(modelId: string): Record<AnimState, string> {
  const def = getModelDef(modelId)
  return clipMapFor(def.family)
}
