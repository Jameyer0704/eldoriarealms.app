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
  outfit: ["peasant", "ranger", "body", "arms", "legs", "feet", "pauldron", "bracer", "hood", "belt", "coat"],
  hair: ["hair", "beard", "sphere"],
  accent: ["pauldron", "bracer", "belt", "hood"],
  skin: ["superhero", "skin"],
}

function meshMatchesSlot(meshName: string, slot: string): boolean {
  const lower = meshName.toLowerCase()
  const aliases = SLOT_ALIASES[slot] ?? [slot.toLowerCase()]
  if (lower.includes(slot.toLowerCase())) return true
  return aliases.some((alias) => lower.includes(alias))
}

function isFaceMesh(meshName: string): boolean {
  const lower = meshName.toLowerCase()
  return lower.includes("eye") || lower.includes("brow") || lower === "face" || lower.startsWith("face.")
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

/** Push an authored hue while keeping the baked texture readable. */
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

function slotForMesh(meshName: string, tint: Record<string, string>): { hex: string; amount: number } | null {
  if (isFaceMesh(meshName)) return null
  if (tint.hair && meshMatchesSlot(meshName, "hair")) return { hex: tint.hair, amount: 0.72 }
  if (tint.skin && meshMatchesSlot(meshName, "skin")) return { hex: tint.skin, amount: 0.62 }
  if (tint.accent && meshMatchesSlot(meshName, "accent")) return { hex: tint.accent, amount: 0.4 }
  const outfit = tint.outfit ?? tint.primary
  if (outfit && meshMatchesSlot(meshName, "outfit")) return { hex: outfit, amount: 0.28 }
  for (const [slot, hex] of Object.entries(tint)) {
    if (slot === "outfit" || slot === "primary" || slot === "hair" || slot === "skin" || slot === "accent") continue
    if (meshMatchesSlot(meshName, slot)) return { hex, amount: 0.4 }
  }
  return null
}

/**
 * Recolor cloned materials. `tint` keys are material slots or mesh-name fragments
 * (`outfit`, `hair`, `skin`, `accent`, …) mapped to hex colors.
 */
export function applyTint(
  root: Object3D,
  tint: Record<string, string> | undefined,
  extras?: Pick<OutfitPreset, "emissive" | "emissiveIntensity">,
) {
  if (!tint && !extras?.emissive) return
  root.traverse((node) => {
    const mesh = node as Mesh
    if (!mesh.isMesh) return
    const chosen = tint ? slotForMesh(mesh.name, tint) : null
    if (!chosen && !extras?.emissive) return
    const materials = Array.isArray(mesh.material) ? mesh.material : [mesh.material]
    for (const material of materials) {
      if (!material) continue
      applyColorToMaterial(
        material,
        chosen?.hex ?? "#ffffff",
        chosen?.amount ?? 0,
        extras?.emissive,
        extras?.emissiveIntensity,
      )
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
