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

function skeleton(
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
    ...extras,
  }
}

const KNIGHT_HIDE_HELM = ["Knight_Helmet", "Knight_HelmetVisor"]
const MAGE_HIDE_HAT = ["Mage_Hat"]
const ROGUE_HIDE_CAPE = ["Rogue_Cape"]

export const MODEL_REGISTRY: Record<string, ActorModelDef> = {
  "player.knight": humanoid("player.knight", "knight.glb", "Knight", {
    attackStyle: "onehand",
    outfit: { show: ["Knight_Cape"] },
  }),
  "player.fighter": humanoid("player.fighter", "knight.glb", "Fighter", {
    attackStyle: "onehand",
  }),
  "player.paladin": humanoid("player.paladin", "knight.glb", "Paladin", {
    attackStyle: "onehand",
    outfit: { tint: { outfit: "#d8c48a" } },
  }),
  "player.cleric": humanoid("player.cleric", "knight.glb", "Cleric", {
    attackStyle: "onehand",
    outfit: { hide: KNIGHT_HIDE_HELM, tint: { outfit: "#c9d4e8" } },
  }),
  "player.wizard": humanoid("player.wizard", "mage.glb", "Wizard", {
    attackStyle: "magic",
  }),
  "player.mage": humanoid("player.mage", "mage.glb", "Mage", { attackStyle: "magic" }),
  "player.sorcerer": humanoid("player.sorcerer", "mage.glb", "Sorcerer", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#7a3b8a" } },
  }),
  "player.warlock": humanoid("player.warlock", "mage.glb", "Warlock", {
    attackStyle: "magic",
    outfit: { hide: MAGE_HIDE_HAT, tint: { outfit: "#3b2a4a" } },
  }),
  "player.rogue": humanoid("player.rogue", "rogue.glb", "Rogue", {
    attackStyle: "dual",
  }),
  "player.bard": humanoid("player.bard", "rogue.glb", "Bard", {
    attackStyle: "onehand",
    outfit: { tint: { outfit: "#8a3d4a" } },
  }),
  "player.monk": humanoid("player.monk", "rogue.glb", "Monk", {
    attackStyle: "unarmed",
    outfit: { hide: ROGUE_HIDE_CAPE, tint: { outfit: "#c4b08a" } },
  }),
  "player.ranger": humanoid("player.ranger", "ranger.glb", "Ranger", {
    attackStyle: "bow",
  }),
  "player.druid": humanoid("player.druid", "ranger.glb", "Druid", {
    attackStyle: "magic",
    outfit: { tint: { outfit: "#3f6b45" } },
  }),
  "player.barbarian": humanoid("player.barbarian", "barbarian.glb", "Barbarian", {
    attackStyle: "twohand",
  }),

  "npc.townsfolk.merchant": humanoid("npc.townsfolk.merchant", "mage.glb", "Merchant", {
    outfit: { hide: MAGE_HIDE_HAT, tint: { outfit: "#b08958", hair: "#3a2a22" } },
  }),
  "npc.townsfolk.fisher": humanoid("npc.townsfolk.fisher", "rogue.glb", "Fisher", {
    outfit: { hide: ROGUE_HIDE_CAPE, tint: { outfit: "#4d6d78", hair: "#2c2420" } },
  }),
  "npc.townsfolk.guard": humanoid("npc.townsfolk.guard", "knight.glb", "Harbor Guard", {
    outfit: { show: ["Knight_Helmet", "Knight_Cape"], tint: { outfit: "#5a6570" } },
  }),
  "npc.townsfolk.innkeep": humanoid("npc.townsfolk.innkeep", "rogue.glb", "Innkeep", {
    outfit: { tint: { outfit: "#6e2326", hair: "#7a2a1e" } },
  }),
  "npc.townsfolk.dockhand": humanoid("npc.townsfolk.dockhand", "barbarian.glb", "Dockhand", {
    outfit: { hide: ["Barbarian_BearHat"], tint: { outfit: "#6a5340" } },
  }),

  "npc.nerissa": humanoid("npc.nerissa", "mage.glb", "Nerissa Solis", {
    attackStyle: "magic",
    outfit: {
      hide: MAGE_HIDE_HAT,
      show: ["Mage_Cape"],
      tint: { outfit: "#1f6f78", hair: "#c43b2c", accent: "#d7c08a" },
      emissive: "#1a8a86",
      emissiveIntensity: 0.12,
    },
  }),
  "npc.nerissa_tide": humanoid("npc.nerissa_tide", "mage.glb", "Nerissa Solis", {
    attackStyle: "magic",
    outfit: {
      hide: MAGE_HIDE_HAT,
      show: ["Mage_Cape"],
      tint: { outfit: "#1f6f78", hair: "#c43b2c", accent: "#d7c08a" },
      emissive: "#1a8a86",
      emissiveIntensity: 0.12,
    },
  }),
  "npc.cael": humanoid("npc.cael", "knight.glb", "Lord Cael Maren", {
    outfit: {
      hide: KNIGHT_HIDE_HELM,
      show: ["Knight_Cape"],
      tint: { outfit: "#0b0c12", hair: "#2a2528", accent: "#b9bcc6" },
    },
  }),
  "npc.cael_maren": humanoid("npc.cael_maren", "knight.glb", "Lord Cael Maren", {
    outfit: {
      hide: KNIGHT_HIDE_HELM,
      show: ["Knight_Cape"],
      tint: { outfit: "#0b0c12", hair: "#2a2528", accent: "#b9bcc6" },
    },
  }),
  "npc.kael": humanoid("npc.kael", "ranger.glb", "Kael Thornmantle", {
    attackStyle: "bow",
    outfit: {
      show: ["Ranger_Cape", "Ranger_Quiver"],
      tint: { outfit: "#6b4428", hair: "#1c1614", accent: "#4a3424" },
    },
  }),
  "npc.kael_rivervale": humanoid("npc.kael_rivervale", "ranger.glb", "Kael Thornmantle", {
    attackStyle: "bow",
    outfit: {
      show: ["Ranger_Cape", "Ranger_Quiver"],
      tint: { outfit: "#6b4428", hair: "#1c1614", accent: "#4a3424" },
    },
  }),
  "npc.miri": humanoid("npc.miri", "rogue.glb", "Miri", {
    outfit: { tint: { outfit: "#6e2326", hair: "#7a2a1e" } },
  }),
  "npc.orren": humanoid("npc.orren", "mage.glb", "Orren Vale", {
    attackStyle: "magic",
    outfit: { hide: MAGE_HIDE_HAT, tint: { outfit: "#1a1f33", hair: "#3a3d48" } },
  }),
  "npc.ysra": humanoid("npc.ysra", "ranger.glb", "Ysra Venn", {
    outfit: { hide: ["Ranger_Quiver"], tint: { outfit: "#1e3a5f", hair: "#2a2420" } },
  }),

  "enemy.dock-thug": humanoid("enemy.dock-thug", "rogue-hooded.glb", "Dock Thug", {
    attackStyle: "dual",
    outfit: { show: ["RogueHooded_Mask"], tint: { outfit: "#3a3330" } },
  }),
  "enemy.thug": humanoid("enemy.thug", "barbarian.glb", "Harbor Bruiser", {
    attackStyle: "twohand",
    outfit: { tint: { outfit: "#4a3028" } },
  }),
  "enemy.skeleton.minion": skeleton("enemy.skeleton.minion", "skeleton-minion.glb", "Skeleton"),
  "enemy.skeleton.warrior": skeleton(
    "enemy.skeleton.warrior",
    "skeleton-warrior.glb",
    "Skeleton Warrior",
  ),
  "enemy.skeleton.rogue": skeleton("enemy.skeleton.rogue", "skeleton-rogue.glb", "Skeleton Rogue"),
  "enemy.skeleton.mage": skeleton("enemy.skeleton.mage", "skeleton-mage.glb", "Skeleton Mage", {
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
  cael: "npc.cael",
  "cael-maren": "npc.cael_maren",
  kael: "npc.kael",
  "kael-thornmantle": "npc.kael",
  thug: "enemy.dock-thug",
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
