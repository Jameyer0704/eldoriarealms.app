import {
  Color,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  type Material,
} from "three"

export interface OutfitPreset {
  hide?: string[]
  show?: string[]
  tint?: Record<string, string>
  emissive?: string
  emissiveIntensity?: number
}

const SLOT_ALIASES: Record<string, string[]> = {
  outfit: ["body", "cape", "cloak", "coat"],
  hair: ["head", "hair"],
  accent: ["cape", "cloak", "hat", "hood"],
  skin: ["head", "arm", "leg"],
}

function meshMatchesSlot(meshName: string, slot: string): boolean {
  const lower = meshName.toLowerCase()
  const aliases = SLOT_ALIASES[slot] ?? [slot.toLowerCase()]
  if (lower.includes(slot.toLowerCase())) return true
  return aliases.some((alias) => lower.includes(alias))
}

function cloneMaterial(material: Material): Material {
  return material.clone()
}

export function cloneMaterials(root: Object3D) {
  root.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    mesh.castShadow = true
    mesh.receiveShadow = true
    if (Array.isArray(mesh.material)) {
      mesh.material = mesh.material.map(cloneMaterial)
    } else if (mesh.material) {
      mesh.material = cloneMaterial(mesh.material)
    }
  })
}

export function applyOutfit(root: Object3D, outfit: OutfitPreset | undefined) {
  if (!outfit) return
  const hide = new Set((outfit.hide ?? []).map((name) => name.toLowerCase()))
  const show = new Set((outfit.show ?? []).map((name) => name.toLowerCase()))
  root.traverse((node) => {
    const name = node.name.toLowerCase()
    if (hide.has(name)) node.visible = false
    if (show.has(name)) node.visible = true
  })
}

/** Keep KayKit atlas color readable while pushing the authored hue. */
export function mixTint(hex: string, amount: number): Color {
  return new Color("#ffffff").lerp(new Color(hex), amount)
}

function applyColorToMaterial(
  material: Material,
  hex: string,
  amount: number,
  emissive?: string,
  intensity?: number,
) {
  const std = material as MeshStandardMaterial
  if (!std.color) return
  std.color.copy(mixTint(hex, amount))
  if (emissive && std.emissive) {
    std.emissive.set(emissive)
    std.emissiveIntensity = intensity ?? 0.18
  }
  std.needsUpdate = true
}

/**
 * Recolor cloned materials. `tint` keys are material slots or mesh-name fragments
 * (`outfit`, `hair`, `accent`, `cape`, `head`, …) mapped to hex colors.
 */
export function applyTint(
  root: Object3D,
  tint: Record<string, string> | undefined,
  extras?: Pick<OutfitPreset, "emissive" | "emissiveIntensity">,
) {
  if (!tint && !extras?.emissive) return
  const entries = Object.entries(tint ?? {})
  const fallback = tint?.outfit ?? tint?.primary ?? entries[0]?.[1]

  root.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) {
      if (!material) continue
      let chosen: string | undefined
      let amount = 0.34
      for (const [slot, hex] of entries) {
        if (slot === "outfit" || slot === "primary" || meshMatchesSlot(mesh.name, slot)) {
          chosen = hex
          amount = slot === "hair" || meshMatchesSlot(mesh.name, "hair") ? 0.84 : 0.34
          if (slot !== "outfit" && slot !== "primary") break
        }
      }
      if (!chosen) chosen = fallback
      if (chosen || extras?.emissive) {
        applyColorToMaterial(
          material,
          chosen ?? "#ffffff",
          amount,
          extras?.emissive,
          extras?.emissiveIntensity,
        )
      }
    }
  })
}

export function applyLook(root: Object3D, outfit: OutfitPreset | undefined, specTint?: Record<string, string>) {
  if (!root.userData.lookCloned) {
    cloneMaterials(root)
    root.userData.lookCloned = true
  }
  applyOutfit(root, outfit)
  applyTint(root, { ...(outfit?.tint ?? {}), ...(specTint ?? {}) }, outfit)
}
